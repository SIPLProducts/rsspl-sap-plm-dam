import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { getRgpCreateResult } from '@/lib/sapRgpCreate';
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

export const buildRlHodActionPayload = (config: Pick<SapApiConfig, 'bodyTemplate'>, action: HodAction, rlNo: string, remarks: string, gpType: GatePassType) => {
  const t = parseTemplate(config);
  const upper = !!keyFor(t, 'ACTION') && keyFor(t, 'ACTION') === 'ACTION';
  const k = (name: string) => keyFor(t, name) || (upper ? name.toUpperCase() : name.toLowerCase());
  return { ...t, [k('action')]: action, [k('rl_no')]: rlNo.trim(), [k('remarks')]: remarks.trim(), [k('gp_type')]: gpType };
};

export const submitRlHodAction = async (config: SapApiConfig, action: HodAction, rlNo: string, remarks: string, gpType: GatePassType) => {
  if (!rlNo.trim()) throw new Error('Search a Requisition Letter first.');
  if (action === 'Reject' && !remarks.trim()) throw new Error('Remarks are required to reject.');
  const res = await callSapViaProxy({ ...config, method: 'POST' }, buildRlHodActionPayload(config, action, rlNo, remarks, gpType));
  const r = getRgpCreateResult(res.body);
  if (res.status < 200 || res.status >= 300) return { success: false, message: r.message || `SAP returned HTTP ${res.status}.` };
  return { success: r.success, message: r.message || 'SAP did not return a confirmation message.' };
};
