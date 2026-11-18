// Gate Pass (ZPM_RGP / ZPM_NRGP) rules from the FSD sheets. SAP APIs are not supplied yet:
// placeholder configs are Inactive with empty addresses, and every write is blocked until connected.
import { loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';

export type GatePassKind = 'RGP' | 'NRGP';
export type GatePassSlug = 'returnable' | 'non-returnable';
export const kindFromSlug = (s?: string): GatePassKind | null => s === 'returnable' ? 'RGP' : s === 'non-returnable' ? 'NRGP' : null;
export const slugFromKind = (k: GatePassKind): GatePassSlug => k === 'RGP' ? 'returnable' : 'non-returnable';
export const gatePassTitle = (k: GatePassKind) => k === 'RGP' ? 'RETURNABLE GATE PASS' : 'NON RETURNABLE GATE PASS';
export const gatePassTCode = (k: GatePassKind) => k === 'RGP' ? 'ZPM_RGP' : 'ZPM_NRGP';
/** Only the Returnable pass has an Expected Date of Return. */
export const hasReturnDate = (k: GatePassKind) => k === 'RGP';

export const DEPARTMENTS = ['Electrical Department', 'Mechanical Department', 'C&I Department', 'Operations Department', 'HSE Department', 'IT Department', 'Civil Department'];
export const MATERIAL_ROWS = 8;
export const PRINT_ROWS = 9;
export const FIELD_LIMITS = { qty: 6, remarks: 40, preparedBy: 20, purpose: 40, address: 60, vehicle: 10, uom: 8 } as const;

export type GatePassStage = 'store-incharge' | 'plant-scm-head' | 'plant-head';
export const STAGES: { key: GatePassStage; label: string }[] = [
  { key: 'store-incharge', label: 'Store Incharge' },
  { key: 'plant-scm-head', label: 'Plant SCM Head' },
  { key: 'plant-head', label: 'Plant Head' },
];
export type StageDecision = 'approved' | 'rejected' | 'pending';
export interface StageRecord { decision: StageDecision; name: string; date: string }
export type ApprovalHistory = Record<GatePassStage, StageRecord>;
export const emptyHistory = (): ApprovalHistory => ({
  'store-incharge': { decision: 'pending', name: '', date: '' },
  'plant-scm-head': { decision: 'pending', name: '', date: '' },
  'plant-head': { decision: 'pending', name: '', date: '' },
});
/** A stage may act only when every earlier stage approved, nothing was rejected, and it is still pending. */
export const canActOnStage = (h: ApprovalHistory, stage: GatePassStage) => {
  const idx = STAGES.findIndex(s => s.key === stage);
  if (STAGES.some(s => h[s.key].decision === 'rejected')) return false;
  return STAGES.slice(0, idx).every(s => h[s.key].decision === 'approved') && h[stage].decision === 'pending';
};

export interface GatePassRow { code: string; desc: string; uom: string; qty: string; remarks: string }
export interface GatePassForm {
  gpNo: string; rlNo: string; plant: string; plantName: string; date: string; department: string;
  order: string; po: string; address: string; vehicle: string; purpose: string; returnDate: string; preparedBy: string;
}
export const emptyRow = (): GatePassRow => ({ code: '', desc: '', uom: '', qty: '', remarks: '' });
export const emptyRows = () => Array.from({ length: MATERIAL_ROWS }, emptyRow);

export const validateGatePass = (k: GatePassKind, f: GatePassForm, rows: GatePassRow[]): string[] => {
  const e: string[] = [];
  if (!f.rlNo.trim()) e.push('Requisition Letter No. is required.');
  if (!f.plant.trim()) e.push('Plant Code is required.');
  if (!f.department.trim()) e.push('Department is required.');
  if (!f.address.trim()) e.push('Sending To is required.');
  if (!f.purpose.trim()) e.push('Purpose is required.');
  if (hasReturnDate(k) && !f.returnDate) e.push('Expected Date of Return is required.');
  if (hasReturnDate(k) && f.returnDate && f.date && f.returnDate < f.date) e.push('Expected Date of Return cannot be before the Date.');
  const lim: [string, string, number][] = [['Sending To', f.address, FIELD_LIMITS.address], ['Vehicle No.', f.vehicle, FIELD_LIMITS.vehicle], ['Purpose', f.purpose, FIELD_LIMITS.purpose], ['Prepared By', f.preparedBy, FIELD_LIMITS.preparedBy]];
  lim.forEach(([n, v, m]) => { if (v.length > m) e.push(`${n} allows at most ${m} characters.`); });
  const used = rows.filter(r => Object.values(r).some(v => v.trim()));
  if (!used.length) e.push('Enter at least one material row.');
  used.forEach((r, i) => {
    if (!r.desc.trim()) e.push(`Row ${i + 1}: Material Description is required.`);
    if (!/^\d+(\.\d+)?$/.test(r.qty.trim()) || Number(r.qty) <= 0) e.push(`Row ${i + 1}: Quantity must be a positive number.`);
    if (r.qty.length > FIELD_LIMITS.qty) e.push(`Row ${i + 1}: Quantity allows at most ${FIELD_LIMITS.qty} characters.`);
    if (r.remarks.length > FIELD_LIMITS.remarks) e.push(`Row ${i + 1}: Remarks allow at most ${FIELD_LIMITS.remarks} characters.`);
  });
  return e;
};

export type GatePassAction = 'Create' | 'Change' | 'Display' | 'Report' | 'Approve' | 'Reject';
const ACTIONS: GatePassAction[] = ['Create', 'Change', 'Display', 'Report', 'Approve', 'Reject'];
const cfgName = (k: GatePassKind, a: GatePassAction) => `Gate Pass ${k} ${a}`;
const REPORT_TEMPLATE = (k: GatePassKind) => JSON.stringify({ ACTION: 'FETCH_GP_REPORT', PLANT_FROM: [], PLANT_TO: [], DATE_FROM: [], DATE_TO: [], DEPARTMENT_FROM: [], DEPARTMENT_TO: [], MAINTENANCE_ORDER_FROM: [], MAINTENANCE_ORDER_TO: [], PURCHASE_ORDER_FROM: [], PURCHASE_ORDER_TO: [], GP_NO_FROM: [], GP_NO_TO: [], GP_TYPE_FROM: [k], GP_TYPE_TO: [], GP_STATUS_FROM: [], GP_STATUS_TO: [] }, null, 2);
const make = (k: GatePassKind, a: GatePassAction) => a === 'Report' ? ({
  id: `gp-${k.toLowerCase()}-report`, name: cfgName(k, a),
  description: `${gatePassTitle(k)} Report — FETCH_GP_REPORT`,
  module: 'Gate Pass', baseUrl: '', endpointPath: '/dam_form_apis/rgp/gatepass', method: 'PUT',
  authType: 'Basic Auth', sapClient: '300', timeout: '30000', connectionMode: '', status: 'Active' as const,
  username: '', password: '', connectionModeUrl: '', connectionModePassword: '', fields: [], bodyTemplate: REPORT_TEMPLATE(k), bodyRootKey: '',
}) : ({
  id: `gp-${k.toLowerCase()}-${a.toLowerCase()}`, name: cfgName(k, a),
  description: `${gatePassTitle(k)} ${a} — SAP API not supplied yet; enter address, method and body when available`,
  module: 'Gate Pass', baseUrl: '', endpointPath: '', method: a === 'Display' ? 'GET' : a === 'Change' ? 'PUT' : 'POST',
  authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '', status: 'Inactive' as const,
  username: '', password: '', connectionModeUrl: '', connectionModePassword: '', fields: [], bodyTemplate: '', bodyRootKey: '',
});
export const GATE_PASS_CONFIGS = (['RGP', 'NRGP'] as GatePassKind[]).flatMap(k => ACTIONS.map(a => make(k, a)));
export const missingGatePassConfigs = (existing: Array<{ name: string }>) =>
  GATE_PASS_CONFIGS.filter(c => !existing.some(e => e.name.trim().toLowerCase() === c.name.toLowerCase()));

/** Active config with an address for this pass type and action, else null. Never falls back to another type. */
export const findGatePassConfig = (k: GatePassKind, a: GatePassAction, configs: SapApiConfig[] = loadSapConfigs()) =>
  configs.find(c => c.name.trim().toLowerCase() === cfgName(k, a).toLowerCase() && c.status === 'Active' && c.endpointPath.trim()) || null;

export const NOT_CONFIGURED = 'SAP API not configured yet. Nothing was sent to SAP.';
/** Writes stay blocked until the SAP API reply contract is connected; never report success here. */
export const submitGatePassAction = async (k: GatePassKind, a: GatePassAction): Promise<{ ok: false; message: string }> => {
  const cfg = findGatePassConfig(k, a);
  return { ok: false, message: cfg ? `"${cfg.name}" is set up, but its SAP reply format is not connected yet. Nothing was sent to SAP.` : NOT_CONFIGURED };
};
