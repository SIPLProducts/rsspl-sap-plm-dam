// Local PostgreSQL only; never connects to DEV, QAS or Production.
// Run: node --test deploy/qas/release-log.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, chmodSync, chownSync, rmSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('QAS setup is repeatable and enforces self-only roles and release-history RLS', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'qas-release-sql-'));
  const asRoot = process.getuid?.() === 0;
  if (asRoot) { chownSync(root, 65534, 65534); chmodSync(root, 0o700); }
  const run = (binary, args, input) => {
    // Resolve symlinked PostgreSQL binaries so $libdir points to bundled extensions.
    const located = spawnSync('which', [binary], { encoding: 'utf8' });
    assert.equal(located.status, 0, `${binary} must be installed to run this local test`);
    const executable = realpathSync(located.stdout.trim());
    return spawnSync(asRoot ? 'runuser' : executable,
      asRoot ? ['-u', 'nobody', '--', executable, ...args] : args,
      { encoding: 'utf8', input, timeout: 30000 });
  };
  const ok = result => assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const sql = input => run('psql', ['-X', '-h', root, '-p', '55439', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At'], input);
  const admin = '11111111-1111-1111-1111-111111111111';
  const user = '22222222-2222-2222-2222-222222222222';
  const unassigned = '33333333-3333-3333-3333-333333333333';
  const session = (id, statement) => `SET ROLE authenticated; SET request.jwt.claim.sub = '${id}'; ${statement}`;
  const insert = (extra = '') => `INSERT INTO public.sap_config_releases (release_id, generated_at${extra ? ', applied_by' : ''}) VALUES ('test', now()${extra ? `, '${extra}'` : ''});`;
  let started = false;
  try {
    ok(run('initdb', ['-D', path.join(root, 'data'), '-U', 'postgres', '--auth=trust', '--no-locale']));
    ok(run('pg_ctl', ['-D', path.join(root, 'data'), '-l', path.join(root, 'postgres.log'), '-o', `-k ${root} -p 55439 -c listen_addresses=''`, '-w', 'start']));
    started = true;
    // Fixtures mirror QAS's reported role objects. No has_role function is supplied.
    ok(sql(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated, service_role;
      CREATE TYPE public.app_role AS ENUM ('admin', 'user');
      CREATE TABLE public.user_roles (user_id uuid, role public.app_role);
      ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
      INSERT INTO public.user_roles VALUES ('${admin}', 'admin'), ('${user}', 'user');`));
    const setup = readFileSync(new URL('./01_release_log.sql', import.meta.url), 'utf8');
    ok(sql(setup));
    ok(sql(setup));
    const value = (id, query) => {
      const result = sql(session(id, query)); ok(result);
      return result.stdout.trim().split('\n').at(-1);
    };
    assert.equal(value(admin, `SELECT public.has_role('${admin}', 'admin');`), 't');
    assert.equal(value(user, `SELECT public.has_role('${user}', 'user');`), 't');
    assert.equal(value(user, `SELECT public.has_role('${admin}', 'admin');`), 'f');
    assert.equal(value(unassigned, `SELECT public.has_role('${unassigned}', 'admin');`), 'f');
    assert.equal(value('', `SELECT public.has_role('${admin}', 'admin');`), 'f');
    ok(sql(session(admin, insert())));
    assert.equal(value(admin, 'SELECT count(*) FROM public.sap_config_releases;'), '1');
    assert.equal(value(user, 'SELECT count(*) FROM public.sap_config_releases;'), '1');
    assert.equal(value(unassigned, 'SELECT count(*) FROM public.sap_config_releases;'), '0');
    for (const statement of [session(user, insert()), session(unassigned, insert()), session(admin, insert(user))]) {
      const result = sql(statement);
      assert.notEqual(result.status, 0, result.stdout);
      assert.match(result.stderr, /row-level security policy/);
    }
    for (const statement of ['SELECT * FROM public.sap_config_releases;', `SELECT public.has_role('${admin}', 'admin');`]) {
      const result = sql(`SET ROLE anon; ${statement}`);
      assert.notEqual(result.status, 0, result.stdout);
      assert.match(result.stderr, /permission denied/);
    }
    for (const statement of ["UPDATE public.sap_config_releases SET source = 'changed';", 'DELETE FROM public.sap_config_releases;']) {
      const result = sql(session(admin, statement));
      assert.notEqual(result.status, 0, result.stdout);
      assert.match(result.stderr, /permission denied/);
    }
    assert.equal(sql('SELECT count(*) FROM public.user_roles;').stdout.trim(), '2');
  } finally {
    if (started) ok(run('pg_ctl', ['-D', path.join(root, 'data'), '-m', 'immediate', '-w', 'stop']));
    rmSync(root, { recursive: true, force: true });
  }
});