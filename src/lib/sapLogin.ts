/** SAP Login API (POST /pr/login/login with a LOGIN body) and the signed-in SAP session. */
import type { SapApiConfig } from './sapConfig';
import { isSapLoginEndpoint, preferConfirmedConfig } from './sapLoginEndpoint';
import { supabase } from '@/integrations/supabase/client';

export interface SapSession { user: string; firstName: string; lastName: string; email: string; plants: string[]; roles: string[]; activities: string[]; plantRoles?: { werks: string; role: string }[]; roleActivities?: { werks: string; role: string; activities: string[] }[] }
export interface SapAppSession { access_token: string; refresh_token: string }
export const SAP_SESSION_KEY = 'sap_session';

const bodyOf = (c: SapApiConfig): unknown => {
  const raw = (c as unknown as Record<string, unknown>).bodyTemplate ?? (c as unknown as Record<string, unknown>).requestBody ?? (c as unknown as Record<string, unknown>).body;
  if (typeof raw !== 'string') return raw;
  try { return JSON.parse(raw); } catch { return raw; }
};
const hasLoginKey = (c: SapApiConfig) => {
  const b = bodyOf(c);
  if (b && typeof b === 'object') return Object.keys(b).some(k => k.toUpperCase() === 'LOGIN');
  return typeof b === 'string' && /"LOGIN"\s*:/i.test(b);
};
const isLoginAddress = (c: SapApiConfig) =>
  c.status === 'Active' && (c.method || '').toUpperCase() === 'POST' && isSapLoginEndpoint(c.endpointPath || '');

/** Login API = active POST to /pr/login/login whose template has LOGIN; else one named like "Login". Never a Create/Edit/Delete User config. */
export const pickLoginConfig = (configs: SapApiConfig[]) =>
  preferConfirmedConfig(configs, c => isLoginAddress(c) && hasLoginKey(c)) ?? preferConfirmedConfig(configs, c => isLoginAddress(c) && /login/i.test(c.name || '') && !/create|edit|delete|user/i.test(c.name || ''));

export const buildLoginPayload = (user: string, password: string) => ({ LOGIN: { USER: user.trim().toUpperCase(), PASSWORD: password } });

const s = (v: unknown) => (v == null ? '' : String(v).trim());

export function parseLoginReply(body: string): { ok: boolean; message: string; session?: SapSession } {
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return { ok: false, message: body?.trim() ? 'SAP returned an unexpected reply.' : 'SAP returned an empty reply.' }; }
  const row = (Array.isArray(parsed) ? parsed[0] : parsed) as Record<string, unknown> | undefined;
  const msg = s(row?.MESSAGE ?? row?.MSGTXT ?? row?.message ?? row?.error);
  const user = s(row?.USER);
  if (!row || !user) return { ok: false, message: msg || 'Invalid User ID or password.' };
  const status = s(row.STATUS).toUpperCase();
  if (status !== 'ACTIVE') return { ok: false, message: msg || `User ${user} is not active${status ? ` (${status})` : ''}.` };
  const plants = Array.isArray(row.PLANTS) ? row.PLANTS as Record<string, unknown>[] : [];
  const roles = new Set<string>(); const activities = new Set<string>(); const plantRoles: { werks: string; role: string }[] = []; const roleActivities: { werks: string; role: string; activities: string[] }[] = [];
  for (const p of plants) for (const r of (Array.isArray(p.ROLES) ? p.ROLES as Record<string, unknown>[] : [])) {
    if (s(r.ROLE)) { roles.add(s(r.ROLE).toUpperCase()); if (s(p.PLANT)) plantRoles.push({ werks: s(p.PLANT), role: s(r.ROLE) }); }
    const acts: string[] = [];
    for (const a of (Array.isArray(r.ACTIVITIES) ? r.ACTIVITIES : [])) {
      const code = s(typeof a === 'object' && a ? (a as Record<string, unknown>).ACTIVITY : a).toUpperCase();
      if (code) { activities.add(code); acts.push(code); }
    }
    if (s(r.ROLE)) roleActivities.push({ werks: s(p.PLANT), role: s(r.ROLE), activities: acts });
  }
  return { ok: true, message: msg, session: {
    user, firstName: s(row.FIRST_NAME), lastName: s(row.LAST_NAME), email: s(row.EMAIL),
    plants: plants.map(p => s(p.PLANT)).filter(Boolean), roles: [...roles], activities: [...activities], plantRoles, roleActivities,
  } };
}

export async function sapLogin(user: string, password: string): Promise<{ ok: boolean; message: string; session?: SapSession; appSession?: SapAppSession }> {
  try {
    const { data, error } = await supabase.functions.invoke('sap-login', { body: { user: user.trim(), password } });
    if (error) {
      let msg = error.message;
      try { const ctx = (error as { context?: Response }).context; const j = ctx ? await ctx.json() : null; if (j?.error) msg = j.error; } catch { /* keep */ }
      return { ok: false, message: msg || 'Could not reach SAP.' };
    }
    if (data?.error) return { ok: false, message: data.error };
    const reply = parseLoginReply(String(data?.body ?? ''));
    if (!reply.ok && (data?.status < 200 || data?.status >= 300)) return { ok: false, message: reply.message || `SAP request failed (${data?.status}).` };
    return { ...reply, appSession: data?.appSession };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Could not reach SAP.' };
  }
}

export const getSapSession = (): SapSession | null => {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem(SAP_SESSION_KEY) || 'null'); } catch { return null; }
};
export const clearSapSession = () => localStorage.removeItem(SAP_SESSION_KEY);
