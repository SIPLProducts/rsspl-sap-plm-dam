import { callSapViaProxy, loadSapConfigs, resolveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { getSapSession } from '@/lib/sapLogin';
import type { GatePassType } from '@/lib/sapRgpChange';

export type HodAction = 'Approve' | 'Reject' | 'Revoke';
type Rec = Record<string, unknown>;

const parseTemplate = (c: Pick<SapApiConfig, 'bodyTemplate'>): Rec => {
  try { const t = JSON.parse(c.bodyTemplate || '{}'); return t && typeof t === 'object' && !Array.isArray(t) ? t : {}; } catch { return {}; }
};
const keyFor = (r: Rec, k: string) => Object.keys(r).find(x => x.toLowerCase() === k.toLowerCase());

/** Each HOD action uses only its own configured API (identified by name or by the action in its body). */
export const findRlHodActionConfig = (action: HodAction, configs: SapApiConfig[] = loadSapConfigs()) => {
  const usable = configs.filter(c => c.status === 'Active' && (c.method || '').toUpperCase() === 'POST' && /req_letter/i.test(c.endpointPath || ''));
  return usable.find(c => c.name.trim().toLowerCase() === `rl ${action.toLowerCase()}`)
    || usable.find(c => { const t = parseTemplate(c); const k = keyFor(t, 'action'); return !!k && String(t[k]).toLowerCase() === action.toLowerCase(); });
};

/** Reject uses REJECTION_REMARKS; other HOD actions retain REMARKS. No saved template samples reach SAP. */
export const buildRlHodActionPayload = (action: HodAction, rlNo: string, webUser: string, remarks: string) => ({
  ACTION: action.toUpperCase(), RL_NO: rlNo.trim(), WEB_USER: webUser.trim(),
  ...(action === 'Reject' ? { REJECTION_REMARKS: remarks.trim() } : { REMARKS: remarks.trim() }),
});

const EXPECTED: Record<HodAction, string> = { Approve: 'APPROVED', Reject: 'REJECTED', Revoke: 'PENDING' };

/** Success only when SAP returns an S message, no E/A message, the expected STATUS and (when sent) the screen's GP_TYPE. */
export const getRlHodActionResult = (body: unknown, action: HodAction, rlNo: string, gpType: GatePassType) => {
  const p = parseSapBody(body);
  const r: Rec = Array.isArray(p) ? (p.find(x => x && typeof x === 'object') as Rec) || {} : p && typeof p === 'object' ? p as Rec : {};
  const get = (o: Rec, k: string) => { const key = keyFor(o, k); return key ? String(o[key] ?? '').trim() : ''; };
  const mk = keyFor(r, 'MESSAGES');
  const msgs = (mk && Array.isArray(r[mk]) ? r[mk] as unknown[] : []).filter((m): m is Rec => !!m && typeof m === 'object');
  const message = msgs.map(m => get(m, 'MESSAGE')).filter(Boolean).join('\n') || get(r, 'MESSAGE') || get(r, 'MSGTXT');
  const failed = msgs.some(m => /^(e|a)$/i.test(get(m, 'TYPE')));
  const okMsg = msgs.some(m => /^s$/i.test(get(m, 'TYPE')));
  const status = get(r, 'STATUS').toUpperCase();
  const replyType = get(r, 'GP_TYPE').toUpperCase();
  const replyRl = get(r, 'RL_NO').replace(/^0+/, '');
  if (replyType && replyType !== gpType) return { success: false, status, message: `SAP replied for a ${replyType} letter, not ${gpType}.` };
  if (replyRl && replyRl !== rlNo.trim().replace(/^0+/, '')) return { success: false, status, message: `SAP replied for letter ${replyRl}, not ${rlNo}.` };
  const success = okMsg && !failed && status === EXPECTED[action];
  return { success, status, message: message || (success ? `Requisition Letter ${status.toLowerCase()}.` : 'SAP did not confirm the action.') };
};

export const rlWebUser = (config: SapApiConfig) => getSapSession()?.user || resolveConfig(config).username || '';

export const submitRlHodAction = async (config: SapApiConfig, action: HodAction, rlNo: string, remarks: string, gpType: GatePassType) => {
  if (!rlNo.trim()) throw new Error('Search a Requisition Letter first.');
  if (action === 'Reject' && !remarks.trim()) throw new Error('Remarks are required to reject.');
  const res = await callSapViaProxy({ ...config, method: 'POST', bodyRootKey: '' }, buildRlHodActionPayload(action, rlNo, rlWebUser(config), remarks));
  const r = getRlHodActionResult(res.body, action, rlNo, gpType);
  if (res.status < 200 || res.status >= 300) return { success: false, message: r.message !== 'SAP did not confirm the action.' ? r.message : `SAP returned HTTP ${res.status}.` };
  return { success: r.success, message: r.message };
};
