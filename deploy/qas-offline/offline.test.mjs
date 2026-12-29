import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
test('all worker and JWT tests pass with empty Deno cache and network permission denied', () => {
  const cache = mkdtempSync(path.join(tmpdir(), 'dam-offline-deno-'));
  try {
    const staged = path.join(cache, 'staged');
    const prepared = spawnSync('python3', [path.join(here, 'prepare.py'), '--main-dir', path.join(here, 'test-fixtures/main'), '--output', staged], { encoding: 'utf8' });
    assert.equal(prepared.status, 0, prepared.stderr);
    const result = spawnSync('deno', ['test', '--no-config', '--no-lock', '--no-npm', '--no-remote', '--cached-only',
      '--no-check', '--allow-env', `--allow-read=${staged}`, path.join(here, 'worker.test.mjs'), path.join(here, 'router.test.mjs')], {
      encoding: 'utf8', env: { PATH: process.env.PATH, HOME: cache, DENO_DIR: cache,
        SUPABASE_URL: 'http://qas-test.invalid', SUPABASE_ANON_KEY: 'offline-anon-test-only', SUPABASE_SERVICE_ROLE_KEY: 'local-test-only', SAP_MIDDLEWARE_URL: '',
        VERIFY_JWT: 'true', JWT_SECRET: 'local-test-only-not-a-real-key-32bytes', QAS_ROUTER_ROOT: staged },
    });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    console.log(result.stdout);
  } finally { rmSync(cache, { recursive: true, force: true }); }
});
test('staging changes only the dependency import, preserving auth and isolated worker dispatch', () => {
  const temporary = mkdtempSync(path.join(tmpdir(), 'dam-qas-stage-'));
  try {
    const main = path.join(temporary, 'main');
    mkdirSync(main);
    const source = `import * as jose from 'jsr:@panva/jose@6';\nconst VERIFY_JWT = Deno.env.get('VERIFY_JWT') === 'true';\nawait jose.jwtVerify(token, key);\nconst worker = await EdgeRuntime.userWorkers.create({ servicePath, envVars });\nawait worker.fetch(req);\n`;
    writeFileSync(path.join(main, 'index.ts'), source);
    const output = path.join(temporary, 'stage');
    const result = spawnSync('python3', [path.join(here, 'prepare.py'), '--main-dir', main, '--output', output], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(path.join(output, 'main/index.ts'), 'utf8'), source.replace("'jsr:@panva/jose@6'", "'../_vendor/jose.js'"));
    assert.equal(readFileSync(path.join(main, 'index.ts'), 'utf8'), source);
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});
test('staging refuses an unexpected router instead of weakening security', () => {
  const temporary = mkdtempSync(path.join(tmpdir(), 'dam-qas-reject-'));
  try {
    writeFileSync(path.join(temporary, 'index.ts'), "import * as jose from 'jsr:@panva/jose@5';");
    const result = spawnSync('python3', [path.join(here, 'prepare.py'), '--main-dir', temporary, '--output', path.join(temporary, 'stage')]);
    assert.notEqual(result.status, 0);
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});
test('manifest includes current login and role service sources with intact staged artifacts', () => {
  const manifest = JSON.parse(readFileSync(path.join(here, 'manifest.json'), 'utf8'));
  const temporary = mkdtempSync(path.join(tmpdir(), 'dam-qas-integrity-'));
  const hash = content => createHash('sha256').update(content).digest('hex');
  try {
    const staged = path.join(temporary, 'functions');
    const result = spawnSync('python3', [path.join(here, 'prepare.py'), '--main-dir', path.join(here, 'test-fixtures/main'), '--output', staged], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    for (const name of ['sap-login', 'user-management-roles']) {
      const relative = `${name}/index.ts`;
      assert.equal(manifest.files[relative].sourceSha256, hash(readFileSync(path.join(here, '../../supabase/functions', relative))));
    }
    for (const [relative, metadata] of Object.entries(manifest.files)) {
      assert.equal(hash(readFileSync(path.join(staged, relative))), metadata.sha256);
    }
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});
