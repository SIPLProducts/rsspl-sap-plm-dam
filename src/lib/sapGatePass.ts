// Gate Pass create/display/change/approval APIs (POST /dam_form_apis/rgp/gatepass). One reply shape for all
// actions: { success, message, header, items, approvals }. Success only when success === "true" and the
// reply's gpType matches the screen's pass type; nothing is ever retried.
import { callSapViaProxy, resolveConfig, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';
import type { GatePassKind } from '@/lib/gatePass';
import { getSapSession } from '@/lib/sapLogin';
import { sapDocumentDate, sapHeaderDetails, type GatePassSapDetails } from '@/lib/gatePassSapDetails';

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
const s = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());
/** Case-insensitive key lookup with aliases (SAP mixes rlNo / rlno / rINo, gpLevel / gplevel). */
const pick = (o: Rec, ...keys: string[]) => {
  const lower = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_/g, '').toLowerCase(), v]));
  for (const k of keys) { const v = lower[k.replace(/_/g, '').toLowerCase()]; if (v !== undefined && v !== null && s(v) !== '') return s(v); }
  return '';
};

export type GatePassSapAction = 'FETCH_RL' | 'GENERATE_GP' | 'FETCH_GP' | 'UPDATE_GP_REMARKS' | 'APPROVE_GP' | 'REJECT_GP' | 'REVOKE_GP';

export const buildGatePassBody = (action: GatePassSapAction, userId: string, no: string, items?: { itemNo: string; remarks: string }[], remarks?: string) => {
  if (action === 'FETCH_RL' || action === 'GENERATE_GP') return { ACTION: action, USERID: userId, RL_NO: no.trim() };
  if (action === 'UPDATE_GP_REMARKS') return { ACTION: action, USERID: userId, GP_NO: no.trim(), ITEMS: (items || []).map(i => ({ ITEM_NO: String(i.itemNo), REMARKS: i.remarks })) };
  const r = (remarks || '').trim();
  return { ACTION: action, USERID: userId, GP_NO: no.trim(), ...(r && (action === 'REJECT_GP' || action === 'REVOKE_GP') ? { REMARKS: r } : {}) };
};
/** Approver ID: signed-in SAP user first, then the configured SAP username. */
export const gatePassUserId = (cfg: SapApiConfig) => getSapSession()?.user || resolveConfig(cfg).username || '';

export interface GatePassHeader extends GatePassSapDetails {
  rlNo: string; gpNo: string; gpType: string; gpStatus: string; gpLevel: string; plant: string; plantName: string; department: string;
  passDate: string; order: string; po: string; purpose: string; address: string; returnDate: string; vehicle: string;
  reqName: string; reqDate: string; hodName: string; hodDate: string; hodRemarks: string; status: string;
}
export interface GatePassItem { itemNo: string; code: string; desc: string; uom: string; qty: string; remarks: string; equipmentNo?: string; materialType?: string }
export interface GatePassApproval { level: string; code: string; desc: string; approver: string; approverName: string; date: string; status?: string }
export type GatePassResult =
  | { ok: true; message: string; header: GatePassHeader; items: GatePassItem[]; approvals: GatePassApproval[] }
  | { ok: false; message: string };

const qty = (v: string) => (v && !isNaN(Number(v)) ? String(Number(v)) : v);

export const parseGatePassReply = (body: unknown, kind: GatePassKind): GatePassResult => {
  let p: unknown = parseSapBody(body);
  // FETCH_RL can reply with a bare array of flat records (no success/header envelope).
  if (Array.isArray(p)) {
    const recs = p.filter(isObj);
    p = recs.find(r => pick(r, 'gpType').toUpperCase() === kind) ?? recs[0];
  }
  if (!isObj(p)) return { ok: false, message: 'SAP did not return a readable reply.' };
  const flat = !isObj(p.header) && s(p.success) === '' && (pick(p, 'rlNo', 'rlno', 'gpNo') !== '' || Array.isArray(p.items));
  const message = s(p.message);
  if (!flat && s(p.success).toLowerCase() !== 'true') return { ok: false, message: message || 'SAP did not confirm the request.' };
  const h = isObj(p.header) ? p.header : flat ? p : {};
  // Ignore SAP zero/invalid dates before trying a response-only alias.
  const date = (...keys: string[]) => keys.map(key => sapDocumentDate(pick(h, key))).find(Boolean) || '';
  const header: GatePassHeader = {
    rlNo: pick(h, 'rlNo', 'rlno', 'rINo', 'rIno'), gpNo: pick(h, 'gpNo'), gpType: pick(h, 'gpType').toUpperCase(),
    gpStatus: pick(h, 'gpStatus'), gpLevel: pick(h, 'gpLevel'), plant: pick(h, 'plant'), plantName: pick(h, 'plantName'),
    department: pick(h, 'department'), passDate: sapDocumentDate(pick(h, 'passDate')), order: pick(h, 'mntnceOrder', 'maintenanceOrder'),
    po: pick(h, 'purchaseOrder'), purpose: pick(h, 'purpose'), address: pick(h, 'sendAddress', 'sendingTo', 'address'), returnDate: date('returnDate', 'expectedDateOfReturn', 'expectedReturnDate'),
    vehicle: pick(h, 'vehicleNo'), reqName: pick(h, 'reqName'), reqDate: sapDocumentDate(pick(h, 'reqDate')), hodName: pick(h, 'hodName'),
    hodDate: sapDocumentDate(pick(h, 'hodDate')), hodRemarks: pick(h, 'hodRemarks'), status: pick(h, 'status'),
    ...sapHeaderDetails(key => pick(h, key)),
    gpLevel1Date: date('gpLevel1Date', 'gpLevel1ApprovalDate'),
    gpLevel2Date: date('gpLevel2Date', 'gpLevel2ApprovalDate'),
    gpLevel3Date: date('gpLevel3Date', 'gpLevel3ApprovalDate'),
  };
  if (header.gpType && header.gpType !== kind) return { ok: false, message: `This document is a ${header.gpType} gate pass, not ${kind}.` };
  const items = (Array.isArray(p.items) ? p.items.filter(isObj) : []).map(i => ({
    itemNo: pick(i, 'itemNo'), code: pick(i, 'matCode'), desc: pick(i, 'matDesc'), uom: pick(i, 'uom'), qty: qty(pick(i, 'qty')), remarks: pick(i, 'remarks'),
    equipmentNo: pick(i, 'equipmentNo', 'equipment_no', 'equnr'), materialType: pick(i, 'materialType', 'material_type'),
  }));
  const approvals = (Array.isArray(p.approvals) ? p.approvals.filter(isObj) : []).map(a => ({
    level: pick(a, 'relLevel'), code: pick(a, 'relCode'), desc: pick(a, 'relDesc'), approver: pick(a, 'approver'),
    approverName: pick(a, 'approverName', 'approver_name'), date: sapDocumentDate(pick(a, 'relDate', 'approvalDate', 'date')), status: pick(a, 'status'),
  }));
  return { ok: true, message, header, items, approvals };
};

export const callGatePass = async (cfg: SapApiConfig, kind: GatePassKind, action: GatePassSapAction, no: string, items?: { itemNo: string; remarks: string }[], remarks?: string): Promise<GatePassResult> => {
  const res = await callSapViaProxy({ ...cfg, method: 'POST' }, buildGatePassBody(action, gatePassUserId(cfg), no, items, remarks));
  if (res.status < 200 || res.status >= 300) {
    const p = parseSapBody(res.body);
    return { ok: false, message: (isObj(p) && s(p.message)) || `SAP returned HTTP ${res.status}.` };
  }
  return parseGatePassReply(res.body, kind);
};
