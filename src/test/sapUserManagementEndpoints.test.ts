import { describe, expect, it, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { USER_MANAGEMENT_CONFIGS, missingUserManagementConfigs } from '@/lib/sapUserManagementConfigs';
import { isSapLoginEndpoint, preferConfirmedConfig, selectLoginWriteConfig } from '@/lib/sapLoginEndpoint';
import { pickLoginConfig } from '@/lib/sapLogin';
import type { SapApiConfig } from '@/lib/sapConfig';

const { proxy, configs } = vi.hoisted(() => ({ proxy: vi.fn(), configs: { rows: [] as unknown[] } }));
vi.mock('@/lib/sapConfig', () => ({
  callSapViaProxy: proxy, loadSapConfigs: () => configs.rows,
  fetchSapConfigs: vi.fn(), fetchSapSystems: vi.fn(), fetchMiddlewareSettings: vi.fn(),
}));
import { createUser, createRole, fetchUsers, isCreateUserConfig, isDisplayUserConfig, isCreateRoleConfig } from '@/lib/userManagementService';
const config = (name: string, path = '/dam/login/login?sap-client=300') => ({ ...USER_MANAGEMENT_CONFIGS.find(c => c.name === name)!, endpointPath: path });

beforeEach(() => { proxy.mockReset(); configs.rows = []; });
describe('DAM and legacy PR endpoint compatibility', () => {
  it.each(['dam', 'pr'])('recognizes %s endpoints with existing methods', prefix => {
    const path = `/${prefix}/login/login?sap-client=300`;
    expect(isCreateUserConfig(config('Create User', path))).toBe(true);
    expect(isDisplayUserConfig(config('Display Users', path))).toBe(true);
    expect(isCreateRoleConfig(config('Create Roles In User Management', path))).toBe(true);
    expect(pickLoginConfig([config('Create User', path), config('Login API', path)])?.name).toBe('Login API');
    expect(isCreateUserConfig(config('Display Users', path))).toBe(false);
    expect(isDisplayUserConfig(config('Create User', path))).toBe(false);
    expect(isCreateRoleConfig({ ...config('Create Roles In User Management', path), status: 'Inactive' })).toBe(false);
  });
  it.each(['/other/login/login', '/dam/login/login-extra', '/dam/login/login/more'])('rejects unrelated address %s', path => expect(isSapLoginEndpoint(path)).toBe(false));
  it('prefers the SAP-confirmed /pr address when both are configured and keeps a /dam-only setup working', () => {
    const pr = config('Login API', '/pr/login/login'); const dam = config('Login API');
    expect(pickLoginConfig([dam, pr])).toBe(pr);
    expect(pickLoginConfig([dam])).toBe(dam);
    expect(preferConfirmedConfig([config('Display Users'), config('Display Users', '/pr/login/login')], isDisplayUserConfig)?.endpointPath).toContain('/pr/');
  });
});
describe('missing-only defaults', () => {
  it('seeds all nine entries in an empty environment without credentials or fixed SAP hosts', () => {
    expect(missingUserManagementConfigs([])).toHaveLength(9);
    for (const c of USER_MANAGEMENT_CONFIGS) {
      expect(c.baseUrl).toBe(''); expect(c.username).toBe(''); expect(c.password).toBe(''); expect(c.connectionModePassword).toBe('');
      if (c.name !== 'Plant F4 In User Creation') expect(c.endpointPath).toBe('/pr/login/login?sap-client=300');
    }
  });
  it('does not seed over existing legacy renamed or inactive configurations', () => {
    const existing = USER_MANAGEMENT_CONFIGS.map(c => ({ ...c, name: `Custom ${c.name}`, endpointPath: c.endpointPath.replace('/dam/', '/pr/'), status: 'Inactive' as const }));
    expect(missingUserManagementConfigs(existing)).toEqual([]);
  });
  it('preserves saved DAM configurations without changing their templates, status or addresses', () => {
    const existing = USER_MANAGEMENT_CONFIGS.map(c => ({ ...c, endpointPath: c.endpointPath.replace('/pr/login/', '/dam/login/'), status: 'Inactive' as const }));
    const before = structuredClone(existing);
    expect(missingUserManagementConfigs(existing)).toEqual([]);
    expect(existing).toEqual(before);
  });
  it('adds exactly the missing role edit entry, without confusing shared addresses', () => {
    const existing = USER_MANAGEMENT_CONFIGS.filter(c => c.name !== 'Edit Role In User Management');
    expect(missingUserManagementConfigs(existing).map(c => c.name)).toEqual(['Edit Role In User Management']);
    expect(missingUserManagementConfigs([...existing, ...missingUserManagementConfigs(existing)])).toEqual([]);
  });
  it('preserves custom endpoint edits by saved name', () => {
    expect(missingUserManagementConfigs(USER_MANAGEMENT_CONFIGS.map(c => ({ ...c, endpointPath: '/custom' })))).toEqual([]);
  });
});
describe('live service contract with controlled responses', () => {
  it.each(['dam', 'pr'])('calls %s Create once and excludes the Login template', async prefix => {
    configs.rows = [config('Login API', `/${prefix}/login/login`), config('Create User', `/${prefix}/login/login`)];
    proxy.mockResolvedValue({ status: 200, body: '{"STATUS":"TRUE","MESSAGE":"Created"}' });
    const payload = { create: { user: 'TEST' } } as never;
    expect(await createUser(payload)).toMatchObject({ ok: true, message: 'Created' });
    expect(proxy).toHaveBeenCalledTimes(1);
    expect(proxy.mock.calls[0][0].name).toBe('Create User');
    expect(proxy.mock.calls[0][1]).toBe(payload);
  });
  it('calls DAM Display Users GET and parses the reply', async () => {
    configs.rows = [config('Display Users')]; proxy.mockResolvedValue({ status: 200, body: '[{"ZUSER":"TEST","ZWERKS":"3750","ZROLE":"HOD"}]' });
    expect(await fetchUsers()).toMatchObject({ ok: true, users: [{ userId: 'TEST', plantRoles: [{ plant: '3750', role: 'HOD' }] }] });
    expect(proxy.mock.calls[0][0]).toMatchObject({ method: 'GET', endpointPath: '/dam/login/login?sap-client=300' });
  });
  it.each(['POST', 'PUT'])('does not bypass inactive action-specific %s settings using newly seeded siblings', async method => {
    const name = method === 'POST' ? 'Create User' : 'Create Roles In User Management';
    const inactive = { ...config(name, '/pr/login/login'), status: 'Inactive' as const };
    const rows = [inactive, ...missingUserManagementConfigs([inactive])];
    expect(selectLoginWriteConfig(rows, method, 'CREATE')).toBeUndefined();
    expect(selectLoginWriteConfig(rows, method, 'EDIT')?.name).toContain('Edit');
    configs.rows = rows;
    const result = method === 'POST' ? await createUser({ create: { user: 'TEST' } } as never) : await createRole({ CREATE: { ROLE: 'HOD', ROLE_DES: '', ACTIVITY: [] } });
    expect(result).toMatchObject({ ok: false, connected: false });
    expect(proxy).not.toHaveBeenCalled();
  });
  it('preserves genuinely generic legacy write connections', () => {
    const generic = { ...config('Create User', '/pr/login/login'), name: 'User service', bodyTemplate: '' };
    expect(selectLoginWriteConfig([generic], 'POST', 'EDIT')).toBe(generic);
    expect(selectLoginWriteConfig([config('Login API')], 'POST', 'CREATE')).toBeUndefined();
  });
  it('sends the exact role body, surfaces SAP rejection and never retries', async () => {
    configs.rows = [config('Create Roles In User Management')]; proxy.mockResolvedValue({ status: 200, body: '{"STATUS":"FALSE","MESSAGE":"Not allowed"}' });
    const payload = { CREATE: { ROLE: 'HOD', ROLE_DES: '', ACTIVITY: [{ ACTIVITY: 'DASHBOARD' }] } };
    expect(await createRole(payload)).toMatchObject({ ok: false, message: 'Not allowed' });
    expect(proxy).toHaveBeenCalledTimes(1); expect(proxy.mock.calls[0][1]).toBe(payload);
  });
});
describe('server-side login parity', () => {
  const loadWorker = (rows: Record<string, unknown[]>, errors: Record<string, unknown> = {}, env: Record<string, string> = { SUPABASE_URL: 'http://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' }) => {
    let handler: (r: Request) => Promise<Response> = null!;
    const source = readFileSync('supabase/functions/sap-login/index.ts', 'utf8').replace(/^import .*$/gm, '');
    const javascript = ts.transpile(source, { target: ts.ScriptTarget.ES2022 });
    const createClient = () => ({ from: (table: string) => {
      const query = { select: () => query, order: () => query, limit: () => query, then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: errors[table] ? null : rows[table], error: errors[table] }).then(resolve) }; return query;
    } });
    const fetch = vi.fn().mockResolvedValue(new Response('{"USER":"TEST","STATUS":"ACTIVE"}'));
    const z = { object: () => ({ safeParse: (data: any) => ({ success: !!data?.user && !!data?.password, data }) }), string: () => { const chain = { trim: () => chain, min: () => chain, max: () => chain }; return chain; } };
    new Function('Deno', 'createClient', 'z', 'corsHeaders', 'fetch', 'AbortSignal', javascript)({ serve: (h: typeof handler) => { handler = h; }, env: { get: (k: string) => env[k] } }, createClient, z, {}, fetch, { timeout: () => new AbortController().signal });
    const call = async (body: unknown) => { const reply = await handler(new Request('http://worker.test', { method: 'POST', body: JSON.stringify(body) })); return { status: reply.status, json: await reply.json() }; };
    return { call, fetch };
  };
  const loginRow = (prefix: string) => ({ status: 'Active', method: 'POST', endpoint_path: `/${prefix}/login/login?sap-client=300`, body_template: '{"LOGIN":{}}', base_url: 'http://sap.test' });
  const settings = { sap_systems: [{ is_active: true }], sap_middleware_settings: [{ middleware_url: 'http://middleware.test' }] };
  it('calls the SAP-confirmed /pr address when a /dam row is saved as well', async () => {
    const { call, fetch } = loadWorker({ ...settings, sap_api_configs: [loginRow('dam'), loginRow('pr')] });
    expect((await call({ user: 'test', password: 'simulated' })).json).toMatchObject({ status: 200 });
    expect(JSON.parse(fetch.mock.calls[0][1].body).url).toBe('http://sap.test/pr/login/login?sap-client=300');
  });
  it('answers a version check without calling SAP and names the address it will use', async () => {
    const { call, fetch } = loadWorker({ ...settings, sap_api_configs: [loginRow('pr')] });
    expect((await call({ probe: true })).json).toEqual({ service: 'sap-login', contract: 2, settings: { readable: true, problem: '', apis: 1, loginApi: true, loginApiAddress: '/pr/login/login', sapSystem: true, middleware: true } });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('reports a settings read failure as such instead of "no Login API"', async () => {
    const { call, fetch } = loadWorker({ ...settings, sap_api_configs: [loginRow('pr')] }, { sap_api_configs: { message: 'permission denied for table sap_api_configs' } });
    const reply = await call({ user: 'test', password: 'simulated' });
    expect(reply.status).toBe(503);
    expect(reply.json.error).toMatch(/could not read this environment's settings \(API settings: permission denied/);
    expect((await call({ probe: true })).json.settings).toMatchObject({ readable: false, loginApi: false });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('says how many APIs it read when none is a Login API, and still rejects an empty sign-in', async () => {
    const { call } = loadWorker({ ...settings, sap_api_configs: [] });
    expect((await call({ user: 'test', password: 'simulated' })).json.error).toBe('No active Login API (POST /pr/login/login) is set up in API Settings. The login service read 0 APIs from its database.');
    expect((await call({})).status).toBe(400);
  });
  it.each(['dam', 'pr'])('the actual worker accepts %s Login configurations', async prefix => {
    let handler: (r: Request) => Promise<Response> = null!;
    const source = readFileSync('supabase/functions/sap-login/index.ts', 'utf8').replace(/^import .*$/gm, '');
    const javascript = ts.transpile(source, { target: ts.ScriptTarget.ES2022 });
    const rows: Record<string, unknown[]> = {
      sap_api_configs: [{ status: 'Active', method: 'POST', endpoint_path: `/${prefix}/login/login`, body_template: '{"LOGIN":{}}', base_url: 'http://sap.test' }],
      sap_systems: [], sap_middleware_settings: [{ middleware_url: 'http://middleware.test' }],
    };
    const createClient = () => ({ from: (table: string) => {
      const query = { select: () => query, order: () => query, limit: () => query, then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: rows[table] }).then(resolve) }; return query;
    } });
    const fetch = vi.fn().mockResolvedValue(new Response('{"USER":"TEST","STATUS":"ACTIVE"}'));
    const z = { object: () => ({ safeParse: (data: unknown) => ({ success: true, data }) }), string: () => { const chain = { trim: () => chain, min: () => chain, max: () => chain }; return chain; } };
    new Function('Deno', 'createClient', 'z', 'corsHeaders', 'fetch', 'AbortSignal', javascript)({ serve: (h: typeof handler) => { handler = h; }, env: { get: (k: string) => (k.startsWith('SUPABASE_') ? 'x' : undefined) } }, createClient, z, {}, fetch, { timeout: () => new AbortController().signal });
    const reply = await handler(new Request('http://worker.test', { method: 'POST', body: JSON.stringify({ user: 'test', password: 'simulated' }) }));
    expect(await reply.json()).toMatchObject({ status: 200 }); expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ url: `http://sap.test/${prefix}/login/login`, body: { LOGIN: { USER: 'TEST', PASSWORD: 'simulated' } } });
  });
});
