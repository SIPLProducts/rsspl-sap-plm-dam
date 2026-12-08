import { callSapViaProxy, loadSapConfigs, resolveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';
import { getSapSession } from '@/lib/sapLogin';

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
const get = (r: Rec, ...keys: string[]) => {
  for (const k of keys) {
    // SAP may reply in UPPER_SNAKE (RL_NO) or camelCase (rlNo); compare ignoring case and underscores.
    const want = k.replace(/_/g, '').toLowerCase();
    const key = Object.keys(r).find(x => x.toLowerCase() === k.toLowerCase()) ?? Object.keys(r).find(x => x.replace(/_/g, '').toLowerCase() === want);
    if (key && r[key] !== undefined && r[key] !== null) return r[key];
  }
  return undefined;
};
const str = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());

const active = (c: SapApiConfig, method: string) => (c.method || '').toUpperCase() === method && c.status === 'Active' && /req_letter/i.test(c.endpointPath);
export const findRlDisplayConfig = (configs: SapApiConfig[] = loadSapConfigs()) =>
  configs.find(c => c.name.trim().toLowerCase() === 'rl display' && active(c, 'GET')) || configs.find(c => active(c, 'GET'));
/** Change = POST to req_letter whose template has RL_NO and no ACTION (Create/Approve/... carry ACTION); legacy PUT still accepted. */
const isChangeTemplate = (c: SapApiConfig) => { try { const t = JSON.parse(c.bodyTemplate || '{}'); return isObj(t) && 'RL_NO' in t && !('ACTION' in t); } catch { return false; } };
const isChange = (c: SapApiConfig) => active(c, 'PUT') || (active(c, 'POST') && isChangeTemplate(c));
export const findRlChangeConfig = (configs: SapApiConfig[] = loadSapConfigs()) =>
  configs.find(c => c.name.trim().toLowerCase() === 'rl change' && isChange(c)) || configs.find(c => active(c, 'POST') && isChangeTemplate(c)) || configs.find(c => active(c, 'PUT'));

export interface RgpRecordRow { itemNo: string; code: string; desc: string; uom: string; qty: string; equipmentNo: string; materialType: string; raw: Rec }
export interface RgpRecord {
  rlNo: string; gpType: string; plant: string; plantName: string; department: string; passDate: string;
  order: string; po: string; purpose: string; address: string; vehicle: string; returnDate: string; remarks: string;
  reqName: string; status: string; editable: boolean | null; rows: RgpRecordRow[]; raw: Rec;
  reqDate: string; hodName: string; hodDate: string; hodRemarks: string; hodUser: string;
}

export type RgpApproval = 'approved' | 'rejected' | 'pending' | 'unknown';
/** Approval state derived from SAP's STATUS text. */
export const rgpApprovalState = (status: string): RgpApproval => {
  const s = status.trim().toUpperCase();
  if (!s) return 'unknown';
  if (s === 'A' || s.startsWith('APPROV')) return 'approved';
  if (s === 'R' || s.startsWith('REJECT')) return 'rejected';
  if (s.includes('PENDING') || s === 'P') return 'pending';
  return 'unknown';
};

const toIso = (v: unknown) => {
  const s = str(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s === '0000-00-00' ? '' : s;
  if (/^\d{8}$/.test(s) && s !== '00000000') return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`;
  return '';
};
const qtyStr = (v: unknown) => { const n = Number(v); return v === '' || v === undefined || Number.isNaN(n) ? str(v) : String(n); };
const sameRl = (a: string, b: string) => a.replace(/^0+/, '') === b.replace(/^0+/, '') && a.replace(/^0+/, '') !== '';

export const normalizeRgpRecord = (r: Rec): RgpRecord => {
  const items = get(r, 'ITEMS');
  const editable = get(r, 'EDITABLE');
  return {
    rlNo: str(get(r, 'RL_NO')), gpType: str(get(r, 'GP_TYPE')), plant: str(get(r, 'PLANT')), plantName: str(get(r, 'PLANT_NAME')),
    department: str(get(r, 'DEPARTMENT', 'DEPT')), passDate: toIso(get(r, 'PASS_DATE', 'REQ_DATE')),
    order: str(get(r, 'MNTNCE_ORDER')), po: str(get(r, 'PURCHASE_ORDER')), purpose: str(get(r, 'PURPOSE')),
    address: str(get(r, 'SEND_ADDRESS', 'SEND_ADR')), vehicle: str(get(r, 'VEHICLE_NO')),
    returnDate: toIso(get(r, 'RETURN_DATE', 'RET_DATE')), remarks: str(get(r, 'REMARKS')),
    reqName: str(get(r, 'REQ_NAME')), status: str(get(r, 'STATUS')),
    reqDate: toIso(get(r, 'REQ_DATE')), hodName: str(get(r, 'HOD_NAME')), hodDate: toIso(get(r, 'HOD_DATE')),
    hodRemarks: str(get(r, 'HOD_REMARKS')), hodUser: str(get(r, 'HOD_USER')),
    editable: typeof editable === 'boolean' ? editable : /^(true|x)$/i.test(str(editable)) ? true : /^false$/i.test(str(editable)) ? false : null,
    rows: (Array.isArray(items) ? items.filter(isObj) : [])
      .map(i => ({ itemNo: str(get(i, 'ITEM_NO')), code: str(get(i, 'MAT_CODE')), desc: str(get(i, 'MAT_DESC', 'MAT_DESCR')), uom: str(get(i, 'UOM')), qty: qtyStr(get(i, 'QTY')), equipmentNo: str(get(i, 'EQUIPMENT_NO', 'EQUNR')), materialType: str(get(i, 'MATERIAL_TYPE')), raw: i }))
      .sort((a, b) => Number(a.itemNo || 0) - Number(b.itemNo || 0)),
    raw: r,
  };
};

/** Finds the record with the exact RL_NO in an RL Display response; null when absent. */
export type GatePassType = 'RGP' | 'NRGP';
/** RGP accepts records without GP_TYPE (legacy); NRGP requires an explicit NRGP pass type from SAP. */
export const matchesGatePassType = (gpType: string, want: GatePassType) => {
  const t = gpType.trim().toUpperCase();
  return want === 'NRGP' ? t === 'NRGP' : t === '' || t === 'RGP';
};

export const findRgpRecord = (body: unknown, rlNo: string, want: GatePassType = 'RGP'): RgpRecord | null => {
  const parsed = parseSapBody(body);
  const list = Array.isArray(parsed) ? parsed : isObj(parsed) ? (Array.isArray(get(parsed, 'RECORDS')) ? get(parsed, 'RECORDS') as unknown[] : [parsed]) : [];
  const hit = list.filter(isObj).find(r => sameRl(str(get(r, 'RL_NO')), rlNo.trim()) && matchesGatePassType(str(get(r, 'GP_TYPE')), want));
  return hit ? normalizeRgpRecord(hit) : null;
};

/** RL reads use the current web user, never a saved sample when a SAP session exists. */
export const buildRlDisplayPayload = (config: SapApiConfig) => {
  let template: Rec = {};
  try { const parsed = JSON.parse(config.bodyTemplate || '{}'); if (isObj(parsed)) template = parsed; } catch { /* old bodyless config */ }
  return { WEB_USER: getSapSession()?.user?.trim() || str(get(template, 'WEB_USER')) || resolveConfig(config).username.trim() };
};

export const fetchRgpRecord = async (config: SapApiConfig, rlNo: string, want: GatePassType = 'RGP') => {
  const res = await callSapViaProxy({ ...config, method: 'GET' }, buildRlDisplayPayload(config), { fetchCsrfOnRead: false });
  if (res.status < 200 || res.status >= 300) throw new Error(sapMessage(res.body) || `SAP returned HTTP ${res.status}.`);
  return findRgpRecord(res.body, rlNo, want);
};

/** Every record of the requested pass type from an RL Display response, newest RL number first. */
export const listRgpRecords = (body: unknown, want: GatePassType = 'RGP'): RgpRecord[] => {
  const parsed = parseSapBody(body);
  const list = Array.isArray(parsed) ? parsed : isObj(parsed) ? (Array.isArray(get(parsed, 'RECORDS')) ? get(parsed, 'RECORDS') as unknown[] : [parsed]) : [];
  return list.filter(isObj)
    .filter(r => str(get(r, 'RL_NO')) && matchesGatePassType(str(get(r, 'GP_TYPE')), want))
    .map(normalizeRgpRecord)
    .sort((a, b) => b.rlNo.localeCompare(a.rlNo, undefined, { numeric: true }));
};

export const fetchRgpRecords = async (config: SapApiConfig, want: GatePassType = 'RGP') => {
  const res = await callSapViaProxy({ ...config, method: 'GET' }, buildRlDisplayPayload(config), { fetchCsrfOnRead: false });
  if (res.status < 200 || res.status >= 300) throw new Error(sapMessage(res.body) || `SAP returned HTTP ${res.status}.`);
  return listRgpRecords(res.body, want);
};

export interface RgpChangeInput { order: string; po: string; purpose: string; address: string; vehicle: string; returnDate: string; remarks: string }
export interface RgpChangeRow { code: string; desc: string; uom: string; qty: string; equipmentNo?: string; materialType?: string }

/** Plant, Department, RL_NO and GP_TYPE always come from the loaded record — never from the form. */
export const buildRgpChangePayload = (config: Pick<SapApiConfig, 'bodyTemplate'>, rec: RgpRecord, f: RgpChangeInput, rows: RgpChangeRow[], want: GatePassType = 'RGP') => {
  let template: Rec = {};
  try { const t = JSON.parse(config.bodyTemplate || '{}'); if (isObj(t)) template = t; } catch { /* empty */ }
  const blank = Object.fromEntries(Object.keys(template).map(k => [k, typeof template[k] === 'string' ? '' : template[k]]));
  const out: Rec = {
    ...blank,
    RL_NO: rec.rlNo, GP_TYPE: want === 'NRGP' ? 'NRGP' : rec.gpType || 'RGP', PLANT: rec.plant, DEPARTMENT: rec.department,
    MNTNCE_ORDER: f.order.trim(), PURCHASE_ORDER: f.po.trim(), PURPOSE: f.purpose.trim(), SEND_ADDRESS: f.address.trim(),
    VEHICLE_NO: f.vehicle.trim(), RETURN_DATE: f.returnDate.replace(/-/g, ''), REMARKS: f.remarks.trim(),
    ITEMS: rows.filter(r => r.code.trim() || r.desc.trim() || r.qty.trim()).map(r => ({
      MAT_CODE: r.code.trim(), MAT_DESC: r.desc.trim(), EQUIPMENT_NO: (r.equipmentNo || '').trim(), MATERIAL_TYPE: (r.materialType || '').trim(), UOM: r.uom.trim(), QTY: Number(r.qty),
    })),
  };
  if (want === 'NRGP') for (const k of Object.keys(out)) if (/^(return_date|ret_date)$/i.test(k)) delete out[k];
  return out;
};

const messageRows = (body: unknown): Rec[] => {
  const parsed = parseSapBody(body);
  const top = (Array.isArray(parsed) ? parsed : [parsed]).filter(isObj);
  return top.flatMap(r => { const m = get(r, 'MESSAGES'); return Array.isArray(m) ? m.filter(isObj) : [r]; });
};
const sapMessage = (body: unknown) => messageRows(body).map(r => str(get(r, 'MESSAGE', 'MSGTXT'))).filter(Boolean).join('\n');

/** Success only when SAP returns a message and every message is TYPE S and the status isn't ERROR. */
export const getRgpChangeResult = (body: unknown) => {
  const parsed = parseSapBody(body);
  const top = (Array.isArray(parsed) ? parsed : [parsed]).filter(isObj);
  const msgs = messageRows(body);
  const message = sapMessage(body);
  const types = msgs.map(r => str(get(r, 'TYPE', 'MSG_TYPE')).toUpperCase()).filter(Boolean);
  const failed = top.some(r => /^error$/i.test(str(get(r, 'STATUS')))) || types.some(t => t === 'E' || t === 'A');
  return { success: !!message && types.length > 0 && types.every(t => t === 'S') && !failed, message };
};

export const submitRgpChange = async (config: SapApiConfig, rec: RgpRecord, f: RgpChangeInput, rows: RgpChangeRow[], want: GatePassType = 'RGP') => {
  if (!matchesGatePassType(rec.gpType, want)) return { success: false, message: `Requisition ${rec.rlNo} is not a ${want} record.` };
  const method = (config.method || '').toUpperCase() === 'PUT' ? 'PUT' : 'POST';
  const res = await callSapViaProxy({ ...config, method }, buildRgpChangePayload(config, rec, f, rows, want));
  const r = getRgpChangeResult(res.body);
  if (res.status < 200 || res.status >= 300) return { success: false, message: r.message || `SAP returned HTTP ${res.status}.` };
  return { success: r.success, message: r.message || 'SAP did not return a confirmation message. The change was not confirmed.' };
};
