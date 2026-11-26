/** Service layer for User Management SAP calls. */
import type { CreateUserPayload } from './userManagement';
import { callSapViaProxy, fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings, loadSapConfigs, type SapApiConfig } from './sapConfig';

export interface ServiceResult { ok: boolean; connected: boolean; message: string }

/** Create User API = active POST to a /pr/login/login address (identified by address, not name). */
export const isCreateUserConfig = (c: SapApiConfig) =>
  c.status === 'Active' && (c.method || '').toUpperCase() === 'POST' && /\/pr\/login\/login(\?|$)/i.test(c.endpointPath || '');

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
    const config = loadSapConfigs().find(isCreateUserConfig);
    if (!config) return { ok: false, connected: false, message: 'No active Create User API (POST /pr/login/login) is set up in API Settings.' };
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
