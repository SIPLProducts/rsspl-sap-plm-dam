import { describe, expect, it } from 'vitest';
import bundled from '@/config/sapConfigRelease.json';
import {
  blankSecrets, buildRelease, diffRelease, endpointForTarget, releaseRowInsert, releaseRowPatch,
  shouldAutoApply, validateRelease, learnTargetClient, type ReleaseApi, type SapConfigRelease,
} from '@/lib/sapConfigReleaseCore';

const release = bundled as unknown as SapConfigRelease;
const api = (over: Partial<ReleaseApi> = {}): ReleaseApi => ({
  name: 'Login API', method: 'POST', module: 'User Management', description: '', endpointPath: '/pr/login/login?sap-client=300',
  authType: 'Basic Auth', status: 'Active', bodyRootKey: '', bodyTemplate: '{"LOGIN":{"USER":"","PASSWORD":""}}', fields: [], ...over,
});
const make = (apis: ReleaseApi[]): SapConfigRelease => ({ format: 1, releaseId: 'r1', generatedAt: '2026-12-22T00:00:00.000Z', source: { id: 'src', label: 'DEV' }, sourceClient: '300', apis });
const qasRow = (over: Record<string, unknown> = {}) => ({
  id: 'row-1', name: 'Login API', method: 'POST', system: '', module: 'User Management', description: '', endpoint_path: '/pr/login/login?sap-client=300',
  auth_type: 'Basic Auth', status: 'Active', body_root_key: '', body_template: '{ "LOGIN": { "USER": "", "PASSWORD": "" } }', fields: [],
  base_url: 'http://qas-host:8005', sap_client: '300', username: 'QAS_USER', password: 'qas-secret', timeout: '45000',
  connection_mode_url: 'http://127.0.0.1:3010', connection_mode_password: 'qas-proxy-secret', ...over,
});

describe('the release shipped with this build', () => {
  it('is valid, so a build with a broken release fails before deployment', () => {
    expect(validateRelease(release)).toEqual([]);
  });
  it('signs in and manages users on /pr/login/login, never /dam/login/login', () => {
    const loginish = release.apis.filter(a => /login\/login/i.test(a.endpointPath));
    expect(loginish.length).toBeGreaterThanOrEqual(8);
    for (const a of loginish) expect(a.endpointPath).toMatch(/^\/pr\/login\/login\?sap-client=300$/);
    expect(release.apis.some(a => a.name === 'Login API' && a.method === 'POST' && a.status === 'Active')).toBe(true);
  });
  it('carries no host, SAP client column, credential, middleware value or timeout', () => {
    const allowed = ['name', 'method', 'module', 'description', 'endpointPath', 'authType', 'status', 'bodyRootKey', 'bodyTemplate', 'fields'];
    for (const a of release.apis) {
      expect(Object.keys(a).sort()).toEqual([...allowed].sort());
      expect(a.endpointPath).not.toMatch(/:\/\//);
      expect(blankSecrets(a.bodyTemplate)).toBe(a.bodyTemplate);
    }
  });
});

describe('validating a release', () => {
  it('rejects a login address under /dam, a missing Login API, duplicates, hosts, secrets and extra values', () => {
    expect(validateRelease(make([api({ endpointPath: '/dam/login/login?sap-client=300' })])).join(' ')).toMatch(/SAP confirmed \/pr\/login\/login/);
    expect(validateRelease(make([api({ name: 'Display Users', method: 'GET', bodyTemplate: '' })])).join(' ')).toMatch(/no active Login API/);
    expect(validateRelease(make([api(), api()])).join(' ')).toMatch(/more than once/);
    expect(validateRelease(make([api(), api({ name: 'X', endpointPath: 'http://10.1.1.1/x' })])).join(' ')).toMatch(/names no server/);
    expect(validateRelease(make([api({ bodyTemplate: '{"LOGIN":{"USER":"A","PASSWORD":"Test@1234"}}' })])).join(' ')).toMatch(/password or secret/);
    expect(validateRelease(make([{ ...api(), password: 'x' } as unknown as ReleaseApi])).join(' ')).toMatch(/must not contain: password/);
    expect(validateRelease(make([api(), api({ name: 'Y', method: 'GET', status: 'Active', endpointPath: '' })])).join(' ')).toMatch(/active but has no address/);
    expect(validateRelease({ hello: 1 })).not.toEqual([]);
  });
});

describe('building a release from saved APIs', () => {
  it('blanks passwords, leaves out connection values and APIs tied to one SAP system', () => {
    const built = buildRelease([
      qasRow({ body_template: '{"LOGIN":{"USER":"TESTUSER","PASSWORD":"Test@1234"}}' }),
      qasRow({ id: 'row-2', name: 'Create Functional Location', system: 'DEV' }),
    ], { sourceId: 'x', label: 'DEV', generatedAt: '2026-12-22T00:00:00.000Z' });
    expect(built.apis).toHaveLength(1);
    const text = JSON.stringify(built);
    for (const leaked of ['Test@1234', 'qas-secret', 'qas-proxy-secret', 'qas-host', 'QAS_USER', '45000', '127.0.0.1']) expect(text).not.toContain(leaked);
    expect(JSON.parse(built.apis[0].bodyTemplate).LOGIN).toEqual({ USER: 'TESTUSER', PASSWORD: '' });
    expect(validateRelease(built)).toEqual([]);
  });
});

describe('comparing a release with an environment', () => {
  it('adds what is missing, updates what differs, and ignores formatting-only differences', () => {
    const r = make([api(), api({ name: 'Create Notification', bodyTemplate: '{"ITEMS":[{"QLFDPOS":""}],"LONG_TEXT":""}', endpointPath: '/dam/notification/notification?sap-client=300' }), api({ name: 'Display Users', method: 'GET', bodyTemplate: '' })]);
    const diff = diffRelease(r, [qasRow(), qasRow({ id: 'row-2', name: 'create notification ', body_template: '{"ITEMS":[]}', endpoint_path: '/dam/notification/notification?sap-client=300' })]);
    expect(diff.unchanged).toBe(1);
    expect(diff.outdated.map(o => [o.row.id, o.changes])).toEqual([['row-2', ['Request template']]]);
    expect(diff.missing.map(a => a.name)).toEqual(['Display Users']);
  });
  it('writes only release-owned columns, so QAS host, client, credentials, middleware, timeout and on/off switch survive', () => {
    const patch = releaseRowPatch(api(), '300', '300');
    expect(Object.keys(patch).sort()).toEqual(['auth_type', 'body_root_key', 'body_template', 'description', 'endpoint_path', 'fields', 'module']);
    const insert = releaseRowInsert(api(), '300', '300');
    for (const key of ['base_url', 'sap_client', 'username', 'password', 'timeout', 'connection_mode', 'connection_mode_url', 'connection_mode_password']) expect(insert).not.toHaveProperty(key);
  });
  it('reports, but never changes, APIs switched off here or saved only here', () => {
    const diff = diffRelease(make([api()]), [qasRow({ status: 'Inactive' }), qasRow({ id: 'row-9', name: 'Old OData Orders', method: 'GET' })]);
    expect(diff.inactiveHere.map(a => a.name)).toEqual(['Login API']);
    expect(diff.extras.map(r => r.id)).toEqual(['row-9']);
    expect(diff.missing).toEqual([]); expect(diff.outdated).toEqual([]);
  });
  it('replaces a login address saved under /dam with the confirmed /pr address', () => {
    const diff = diffRelease(make([api()]), [qasRow({ endpoint_path: '/dam/login/login?sap-client=300' })]);
    expect(diff.outdated[0].changes).toEqual(['Address']);
    expect(releaseRowPatch(diff.outdated[0].api, '300', '300').endpoint_path).toBe('/pr/login/login?sap-client=300');
  });
  it('does not treat a password sample saved in a template as a difference', () => {
    expect(diffRelease(make([api()]), [qasRow({ body_template: '{"LOGIN":{"USER":"","PASSWORD":"Test@1234"}}' })]).outdated).toEqual([]);
  });
  it('keeps the client this environment already uses, whatever the SAP System client box says', () => {
    expect(endpointForTarget('/pr/login/login?sap-client=300', '300', '400')).toBe('/pr/login/login?sap-client=400');
    expect(endpointForTarget('/odata/x?sap-client=100', '300', '400')).toBe('/odata/x?sap-client=100');
    const r = make([api(), api({ name: 'Display Users', method: 'GET', bodyTemplate: '' }), api({ name: 'Create Work Order', endpointPath: '/dam/workorder/order?sap-client=300', bodyTemplate: '{}' })]);
    // Same client as DEV: nothing is rewritten, and no saved address is ever moved to another client.
    expect(diffRelease(r, [qasRow(), qasRow({ id: 'u', name: 'Display Users', method: 'GET', body_template: '' }), qasRow({ id: 'w', name: 'Create Work Order', endpoint_path: '/dam/workorder/order?sap-client=300', body_template: '{}' })]).outdated).toEqual([]);
    // An environment on client 400 keeps 400 on matching rows, and gets 400 on added and moved addresses.
    const rows400 = [qasRow({ endpoint_path: '/pr/login/login?sap-client=400' }), qasRow({ id: 'w', name: 'Create Work Order', endpoint_path: '/sap/opu/odata/sap/API_MAINTORDER/MaintenanceOrder?sap-client=100', body_template: '{}' })];
    const diff = diffRelease(r, rows400);
    expect(learnTargetClient(r, rows400)).toBe('400');
    expect(diff.outdated.map(o => [o.row.id, o.patch.endpoint_path])).toEqual([['w', '/dam/workorder/order?sap-client=400']]);
    expect(releaseRowInsert(diff.missing[0], r.sourceClient, learnTargetClient(r, rows400)).endpoint_path).toBe('/pr/login/login?sap-client=400');
    // Nothing to learn from: the released address is used as it is.
    expect(diffRelease(r, [qasRow({ endpoint_path: '/dam/login/login?sap-client=100' })]).outdated[0].patch.endpoint_path).toBe('/pr/login/login?sap-client=300');
  });
  it('leaves APIs tied to one SAP system alone', () => {
    const diff = diffRelease(make([api()]), [qasRow({ system: 'QAS', body_template: '{}' })]);
    expect(diff.missing.map(a => a.name)).toEqual(['Login API']); expect(diff.outdated).toEqual([]); expect(diff.extras).toEqual([]);
  });
});

describe('applying a bundled release without asking', () => {
  const r = make([api()]);
  const applied = (generated_at: string) => ({ available: true, latest: { release_id: 'old', generated_at, applied_at: generated_at } });
  it('happens once per newer release on a target environment only', () => {
    expect(shouldAutoApply(r, { available: true }, false)).toBe(true);
    expect(shouldAutoApply(r, applied('2026-12-01T00:00:00.000Z'), false)).toBe(true);
    expect(shouldAutoApply(r, applied('2026-12-22T00:00:00.000Z'), false)).toBe(false);
    expect(shouldAutoApply(r, applied('2026-12-25T00:00:00.000Z'), false)).toBe(false);
    expect(shouldAutoApply(r, { available: true }, true)).toBe(false);
    expect(shouldAutoApply(r, { available: false }, false)).toBe(false);
  });
});
