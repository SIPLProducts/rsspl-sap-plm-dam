import { callSapViaProxy, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import { getRgpCreateResult } from '@/lib/sapRgpCreate';

export type RlApprovalAction = 'Approve' | 'Reject' | 'Revoke';

const parse = (c: Pick<SapApiConfig, 'bodyTemplate'>): Record<string, unknown> => {
  try { const p = JSON.parse(c.bodyTemplate || '{}'); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; } catch { return {}; }
};
const keyOf = (r: Record<string, unknown>, k: string) => Object.keys(r).find(x => x.toLowerCase() === k.toLowerCase());
const actionOf = (c: SapApiConfig) => { const t = parse(c); const k = keyOf(t, 'action'); return k ? String(t[k]).trim().toLowerCase() : ''; };

/** Each action uses only its own configured API: name "RL <Action>" or a req_letter POST whose template action matches. */
export const findRlApprovalConfig = (action: RlApprovalAction, configs: SapApiConfig[] = loadSapConfigs()) => {
  const ok = (c: SapApiConfig) => c.status === 'Active' && (c.method || '').toUpperCase() === 'POST' && /req_letter/i.test(c.endpointPath || '');
  const a = action.toLowerCase();
  return configs.find(c => ok(c) && c.name.trim().toLowerCase() === `rl ${a}` && (actionOf(c) === a || actionOf(c) === ''))
    || configs.find(c => ok(c) && actionOf(c) === a);
};

/** Overlays the selected RL number and remarks onto the configured template; other keys are kept. */
export const buildRlApprovalPayload = (config: Pick<SapApiConfig, 'bodyTemplate'>, action: RlApprovalAction, rlNo: string, remarks: string) => {
  const no = rlNo.trim();
  if (!no) throw new Error('Select a Requisition Letter first.');
  const t = parse(config);
  const out: Record<string, unknown> = { ...t };
  out[keyOf(t, 'action') || 'action'] = action;
  out[keyOf(t, 'rl_no') || 'rl_no'] = no;
  out[keyOf(t, 'remarks') || 'remarks'] = remarks.trim();
  return out;
};

export const submitRlApproval = async (action: RlApprovalAction, rlNo: string, remarks: string) => {
  const config = findRlApprovalConfig(action);
  if (!config) return { success: false, message: `No active "RL ${action}" API found in SAP API Settings.` };
  const payload = buildRlApprovalPayload(config, action, rlNo, remarks);
  const res = await callSapViaProxy({ ...config, method: 'POST' }, payload);
  const r = getRgpCreateResult(res.body);
  if (res.status < 200 || res.status >= 300) return { success: false, message: r.message || `SAP returned HTTP ${res.status}.` };
  return { success: r.success, message: r.message || 'SAP did not return a confirmation message.' };
};
