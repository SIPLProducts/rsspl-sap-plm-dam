/** Service layer for User Management SAP calls. */
import type { CreateUserPayload } from './userManagement';
import { callSapViaProxy, fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings, loadSapConfigs, type SapApiConfig } from './sapConfig';

import { isSapLoginEndpoint, preferDamConfig, selectLoginWriteConfig } from './sapLoginEndpoint';

export interface ServiceResult { ok: boolean; connected: boolean; message: string }

/** Create User API = active POST to a /dam/login/login or /pr/login/login address (identified by address, not name). */
export const isCreateUserConfig = (c: SapApiConfig) =>
  c.status === 'Active' && (c.method || '').toUpperCase() === 'POST' && isSapLoginEndpoint(c.endpointPath || '');

export function parseCreateUserReply(body: string): ServiceResult {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return { ok: false, connected: true, message: body?.trim() ? body.slice(0, 300) : 'SAP returned an empty reply.' }; }
  const row = (Array.isArray(parsed) ? parsed[0] : parsed) as Record<string, unknown> | undefined;
  const status = String(row?.STATUS ?? row?.status ?? '').trim().toUpperCase();
  const message = String(row?.MESSAGE ?? row?.message ?? row?.MSGTXT ?? row?.error ?? '').trim();
  const ok = status === 'TRUE';
  return { ok, connected: true, message: message || (ok ? 'User created successfully.' : 'SAP did not confirm the user was created.') };
}

export async function createUser(payload: CreateUserPayload): Promise<ServiceResult> {
  try {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
    const action = Object.keys(payload).map(k => k.toUpperCase()).find(k => ['CREATE', 'EDIT', 'DELETE'].includes(k)) || 'CREATE';
    const config = selectLoginWriteConfig(loadSapConfigs(), 'POST', action);
    if (!config) return { ok: false, connected: false, message: 'No active Create User API (POST /dam/login/login or /pr/login/login) is set up in API Settings.' };
    const result = await callSapViaProxy({ ...config, method: 'POST', bodyRootKey: '' }, payload);
    const reply = parseCreateUserReply(result.body);
    if (result.status < 200 || result.status >= 300) return { ok: false, connected: true, message: reply.message || `SAP request failed (${result.status}).` };
    return reply;
  } catch (e) {
    return { ok: false, connected: false, message: e instanceof Error ? e.message : 'Could not reach SAP.' };
  }
}

export async function editUser(payload: import('./userManagement').EditUserPayload): Promise<ServiceResult> {
  const r = await createUser(payload as unknown as CreateUserPayload);
  if (r.ok || !r.connected) return r;
  return { ...r, message: r.message === 'SAP did not confirm the user was created.' ? 'SAP did not confirm the user was updated.' : r.message };
}

export const buildDeleteUserPayload = (userId: string) => ({ DELETE: { USER: userId.trim() } });

export async function deleteUser(userId: string): Promise<ServiceResult> {
  const r = await createUser(buildDeleteUserPayload(userId) as unknown as CreateUserPayload);
  if (r.ok || !r.connected) return r;
  return { ...r, message: r.message === 'SAP did not confirm the user was created.' ? 'SAP did not confirm the user was deleted.' : r.message };
}

/** Display Users API = active GET to a /dam/login/login or /pr/login/login address (identified by address, not name). */
export const isDisplayUserConfig = (c: SapApiConfig) =>
  c.status === 'Active' && (c.method || '').toUpperCase() === 'GET' && isSapLoginEndpoint(c.endpointPath || '');

export interface SapUserRow { userId: string; firstName: string; lastName: string; email: string; contact: string; status: string; plantRoles: { plant: string; role: string }[] }

const s = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());

/** SAP passwords from the last Display reply, kept in memory only for prefilling the Edit form. */
const sapPasswords = new Map<string, { password: string; confirm: string }>();
export const getSapPassword = (userId: string) => sapPasswords.get(userId.trim());
/** One SAP row per user+plant+role; rows sharing ZUSER become one user. Passwords never go on user rows. */
export function parseDisplayUsersReply(body: string): { ok: boolean; message: string; users: SapUserRow[] } {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return { ok: false, message: body?.trim() ? body.slice(0, 300) : 'SAP returned an empty reply.', users: [] }; }
  const rows = (Array.isArray(parsed) ? parsed : [parsed]).filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
  const withUser = rows.filter(r => s(r.ZUSER));
  if (!withUser.length) {
    const r = rows[0];
    const status = s(r?.STATUS).toUpperCase();
    const msg = s(r?.MESSAGE ?? r?.MSGTXT ?? r?.message);
    if (status === 'FALSE' || (msg && status !== 'TRUE')) return { ok: false, message: msg || 'SAP did not return users.', users: [] };
    return { ok: true, message: msg || 'No users found in SAP.', users: [] };
  }
  const map = new Map<string, SapUserRow>();
  sapPasswords.clear();
  for (const r of withUser) {
    const id = s(r.ZUSER);
    if (!sapPasswords.has(id) && (s(r.ZPASSWORD) || s(r.ZCONFPSWD))) sapPasswords.set(id, { password: s(r.ZPASSWORD), confirm: s(r.ZCONFPSWD) || s(r.ZPASSWORD) });
    let u = map.get(id);
    if (!u) { u = { userId: id, firstName: s(r.ZFIRST_NAME), lastName: s(r.ZLAST_NAME), email: s(r.ZEMAIL), contact: s(r.ZCONTACT), status: s(r.ZSTATUS), plantRoles: [] }; map.set(id, u); }
    const plant = s(r.ZWERKS), role = s(r.ZROLE);
    if ((plant || role) && !u.plantRoles.some(p => p.plant === plant && p.role === role)) u.plantRoles.push({ plant, role });
  }
  const users = [...map.values()];
  return { ok: true, message: `${users.length} user${users.length === 1 ? '' : 's'} loaded from SAP.`, users };
}

export async function fetchUsers(): Promise<{ ok: boolean; connected: boolean; message: string; users: SapUserRow[] }> {
  try {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
    const config = preferDamConfig(loadSapConfigs(), isDisplayUserConfig);
    if (!config) return { ok: false, connected: false, message: 'No active Display Users API (GET /dam/login/login or /pr/login/login) is set up in API Settings.', users: [] };
    const result = await callSapViaProxy({ ...config, method: 'GET' });
    const reply = parseDisplayUsersReply(result.body);
    if (result.status < 200 || result.status >= 300) return { ok: false, connected: true, message: reply.message || `SAP request failed (${result.status}).`, users: [] };
    return { ...reply, connected: true };
  } catch (e) {
    return { ok: false, connected: false, message: e instanceof Error ? e.message : 'Could not reach SAP.', users: [] };
  }
}

/** Create Role API = active PUT to a /dam/login/login or /pr/login/login address (identified by method + address, not name). */
export const isCreateRoleConfig = (c: SapApiConfig) =>
  c.status === 'Active' && (c.method || '').toUpperCase() === 'PUT' && isSapLoginEndpoint(c.endpointPath || '');

/** Screen address -> SAP activity code, e.g. /notifications/create -> NOTIFICATIONS_CREATE. */
export const screenActivityCode = (screen: string) =>
  screen.replace(/^\/+|\/+$/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'DASHBOARD';

export const buildCreateRolePayload = (code: string, description: string, screens: string[]) => ({
  CREATE: {
    ROLE: code.trim(),
    ROLE_DES: description.trim(),
    ACTIVITY: [...new Set(screens.map(screenActivityCode))].map(a => ({ ACTIVITY: a })),
  },
});

export function parseCreateRoleReply(body: string): ServiceResult {
  const r = parseCreateUserReply(body);
  let status = '';
  try { const p = JSON.parse(body); const row = Array.isArray(p) ? p[0] : p; status = String(row?.STATUS ?? row?.status ?? '').trim().toUpperCase(); } catch { /* non-JSON */ }
  const ok = status === 'SUCCESS' || status === 'TRUE';
  const message = r.message === 'User created successfully.' || r.message === 'SAP did not confirm the user was created.' ? '' : r.message;
  return { ok, connected: true, message: message || (ok ? 'Role created successfully.' : 'SAP did not confirm the role was created.') };
}

export async function createRole(payload: ReturnType<typeof buildCreateRolePayload>): Promise<ServiceResult> {
  try {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
    const action = Object.keys(payload).map(k => k.toUpperCase()).find(k => ['CREATE', 'EDIT', 'DELETE'].includes(k)) || 'CREATE';
    const config = selectLoginWriteConfig(loadSapConfigs(), 'PUT', action);
    if (!config) return { ok: false, connected: false, message: 'No active Create Role API (PUT /dam/login/login or /pr/login/login) is set up in API Settings.' };
    const result = await callSapViaProxy({ ...config, method: 'PUT', bodyRootKey: '' }, payload);
    const reply = parseCreateRoleReply(result.body);
    if (result.status < 200 || result.status >= 300) return { ok: false, connected: true, message: reply.message || `SAP request failed (${result.status}).` };
    return reply;
  } catch (e) {
    return { ok: false, connected: false, message: e instanceof Error ? e.message : 'Could not reach SAP.' };
  }
}

export const buildEditRolePayload = (code: string, description: string, screens: string[]) => ({
  EDIT: buildCreateRolePayload(code, description, screens).CREATE,
});

export async function editRole(payload: ReturnType<typeof buildEditRolePayload>): Promise<ServiceResult> {
  const r = await createRole(payload as unknown as ReturnType<typeof buildCreateRolePayload>);
  if (!r.connected) return r;
  if (r.message === 'Role created successfully.') return { ...r, message: 'Role updated successfully.' };
  if (r.message === 'SAP did not confirm the role was created.') return { ...r, message: 'SAP did not confirm the role was updated.' };
  return r;
}

export const buildDeleteRolePayload = (code: string) => ({ DELETE: { ROLE: code.trim() } });

export function parseDeleteRoleReply(body: string): ServiceResult {
  const r = parseCreateRoleReply(body);
  if (r.message === 'Role created successfully.') return { ...r, message: 'Role deleted successfully.' };
  if (r.message === 'SAP did not confirm the role was created.') return { ...r, message: 'SAP did not confirm the role was deleted.' };
  return r;
}

export async function deleteRole(code: string): Promise<ServiceResult> {
  try {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
    const config = selectLoginWriteConfig(loadSapConfigs(), 'PUT', 'DELETE');
    if (!config) return { ok: false, connected: false, message: 'No active Role API (PUT /dam/login/login or /pr/login/login) is set up in API Settings.' };
    const result = await callSapViaProxy({ ...config, method: 'PUT', bodyRootKey: '' }, buildDeleteRolePayload(code));
    const reply = parseDeleteRoleReply(result.body);
    if (result.status < 200 || result.status >= 300) return { ok: false, connected: true, message: reply.message || `SAP request failed (${result.status}).` };
    return reply;
  } catch (e) {
    return { ok: false, connected: false, message: e instanceof Error ? e.message : 'Could not reach SAP.' };
  }
}

/** Plant F4 API = active GET to a /pr/pr_attachments/approval address (identified by address, not name). */
export const isPlantF4Config = (c: SapApiConfig) =>
  c.status === 'Active' && (c.method || '').toUpperCase() === 'GET' && /\/(?:dam|pr)\/pr_attachments\/approval\/?(?:\?|$)/i.test((c.endpointPath || '').trim());

export interface SapPlant { code: string; name: string }
export function parsePlantsReply(body: string): { ok: boolean; message: string; plants: SapPlant[] } {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return { ok: false, message: body?.trim() ? body.slice(0, 300) : 'SAP returned an empty reply.', plants: [] }; }
  const rows = (Array.isArray(parsed) ? parsed : [parsed]).filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
  const plants: SapPlant[] = [];
  for (const r of rows) { const code = s(r.WERKS); if (code && !plants.some(p => p.code === code)) plants.push({ code, name: s(r.NAME1) }); }
  if (!plants.length) { const msg = s(rows[0]?.MESSAGE ?? rows[0]?.MSGTXT); return { ok: !msg, message: msg || 'SAP returned no plants.', plants }; }
  return { ok: true, message: `${plants.length} plants loaded.`, plants };
}

export async function fetchPlants(): Promise<{ ok: boolean; connected: boolean; message: string; plants: SapPlant[] }> {
  try {
    await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
    const config = loadSapConfigs().find(isPlantF4Config);
    if (!config) return { ok: false, connected: false, message: 'No active Plant API (GET /pr/pr_attachments/approval) is set up in API Settings.', plants: [] };
    const result = await callSapViaProxy({ ...config, method: 'GET' });
    const reply = parsePlantsReply(result.body);
    if (result.status < 200 || result.status >= 300) return { ok: false, connected: true, message: reply.message || `SAP request failed (${result.status}).`, plants: [] };
    return { ...reply, connected: true };
  } catch (e) {
    return { ok: false, connected: false, message: e instanceof Error ? e.message : 'Could not reach SAP.', plants: [] };
  }
}
