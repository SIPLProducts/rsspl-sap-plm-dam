// Gate Pass Report (ACTION=FETCH_GP_REPORT). Read-only: GP_TYPE_FROM is always the screen's pass type,
// so the RGP report can never show NRGP passes and vice versa.
import { callSapViaProxy, type SapApiConfig } from '@/lib/sapConfig';
import { parseSapBody } from '@/lib/sapNotificationChange';
import type { GatePassKind } from '@/lib/gatePass';
import { sapDocumentDate } from '@/lib/gatePassSapDetails';

type Rec = Record<string, unknown>;
const isObj = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
const s = (v: unknown) => (v === undefined || v === null ? '' : String(v).trim());
const one = (v: string) => (v.trim() ? [v.trim()] : []);
const sapDate = (v: string) => v.replace(/-/g, '');

export interface GatePassReportFilters {
  plantFrom: string; plantTo: string; dateFrom: string; dateTo: string; deptFrom: string; deptTo: string;
  orderFrom: string; orderTo: string; poFrom: string; poTo: string; gpFrom: string; gpTo: string; statusFrom: string; statusTo: string;
}
export const emptyReportFilters = (): GatePassReportFilters => ({
  plantFrom: '', plantTo: '', dateFrom: '', dateTo: '', deptFrom: '', deptTo: '', orderFrom: '', orderTo: '',
  poFrom: '', poTo: '', gpFrom: '', gpTo: '', statusFrom: '', statusTo: '',
});

export const buildGatePassReportBody = (kind: GatePassKind, f: GatePassReportFilters) => ({
  ACTION: 'FETCH_GP_REPORT',
  PLANT_FROM: one(f.plantFrom), PLANT_TO: one(f.plantTo),
  DATE_FROM: one(sapDate(f.dateFrom)), DATE_TO: one(sapDate(f.dateTo)),
  DEPARTMENT_FROM: one(f.deptFrom), DEPARTMENT_TO: one(f.deptTo),
  MAINTENANCE_ORDER_FROM: one(f.orderFrom), MAINTENANCE_ORDER_TO: one(f.orderTo),
  PURCHASE_ORDER_FROM: one(f.poFrom), PURCHASE_ORDER_TO: one(f.poTo),
  GP_NO_FROM: one(f.gpFrom), GP_NO_TO: one(f.gpTo),
  GP_TYPE_FROM: [kind], GP_TYPE_TO: [],
  GP_STATUS_FROM: one(f.statusFrom), GP_STATUS_TO: one(f.statusTo),
});

export interface GatePassReportRow {
  gpNo: string; gpType: string; gpStatus: string; gpLevel: string; rlNo: string; plant: string; plantName: string; department: string;
  passDate: string; maintenanceOrder: string; purchaseOrder: string; purpose: string; sendAddress: string; returnDate: string;
  vehicleNo: string; requester: string; hodName: string; hodDate: string; hodRemarks: string; itemNo: string;
  materialCode: string; materialDesc: string; uom: string; quantity: string; itemRemarks: string;
}
const KEYS: (keyof GatePassReportRow)[] = ['gpNo', 'gpType', 'gpStatus', 'gpLevel', 'rlNo', 'plant', 'plantName', 'department', 'passDate', 'maintenanceOrder', 'purchaseOrder', 'purpose', 'sendAddress', 'returnDate', 'vehicleNo', 'requester', 'hodName', 'hodDate', 'hodRemarks', 'itemNo', 'materialCode', 'materialDesc', 'uom', 'quantity', 'itemRemarks'];

export type GatePassReportResult = { ok: true; rows: GatePassReportRow[]; message: string } | { ok: false; message: string };

/** Accepts only success=true with a data array; rows of the other pass type are dropped. */
export const parseGatePassReport = (body: unknown, kind: GatePassKind): GatePassReportResult => {
  const p = parseSapBody(body);
  if (!isObj(p)) return { ok: false, message: 'SAP did not return a report.' };
  const message = s(p.message);
  if (p.success !== true && s(p.success).toLowerCase() !== 'true') return { ok: false, message: message || 'SAP did not confirm the report.' };
  const data = Array.isArray(p.data) ? p.data.filter(isObj) : [];
  const rows = data.map(r => {
    const fields = Object.fromEntries(Object.entries(r).map(([key, value]) => [key.replace(/_/g, '').toLowerCase(), value]));
    const read = (...keys: string[]) => keys.map(key => s(fields[key.toLowerCase()])).find(Boolean) || '';
    return { ...Object.fromEntries(KEYS.map(k => [k, read(k)])),
      requester: read('preparedBy'),
      sendAddress: read('sendAddress', 'sendingTo', 'address'),
      returnDate: ['returnDate', 'expectedDateOfReturn', 'expectedReturnDate'].map(key => sapDocumentDate(read(key))).find(Boolean) || '',
    } as unknown as GatePassReportRow;
  })
    .filter(r => r.gpType.toUpperCase() === kind);
  return { ok: true, rows, message };
};

export const fetchGatePassReport = async (cfg: SapApiConfig, kind: GatePassKind, f: GatePassReportFilters) => {
  const res = await callSapViaProxy({ ...cfg, method: 'PUT' }, buildGatePassReportBody(kind, f));
  if (res.status < 200 || res.status >= 300) {
    const p = parseSapBody(res.body);
    return { ok: false, message: (isObj(p) && s(p.message)) || `SAP returned HTTP ${res.status}.` } as GatePassReportResult;
  }
  return parseGatePassReport(res.body, kind);
};
