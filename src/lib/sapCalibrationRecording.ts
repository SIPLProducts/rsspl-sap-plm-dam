import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';
import type { CalibrationLot, InspectionCharacteristic } from '@/components/calibration/calibrationRecordingData';

export const UD_ENDPOINT = '/dam_cal/usage_decision/decision?sap-client=300';
export const RR_ENDPOINT = '/dam_cal/results_recordi/record?sap-client=300';
type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? v as Rec : {});
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
const get = (r: Rec, ...keys: string[]) => { for (const k of keys) { const f = Object.keys(r).find(x => x.toUpperCase() === k); if (f && s(r[f])) return s(r[f]); } return ''; };

const fallback = (name: string, endpointPath: string) => ({
  id: name, name, baseUrl: '', endpointPath, method: 'POST', authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
  connectionModeUrl: '', connectionModePassword: '', username: '', password: '', status: 'Active', fields: [], responsePreview: '',
} as unknown as SapApiConfig);
const find = (re: RegExp, name: string, path: string) => getActiveConfigs('POST').find(c => re.test(c.endpointPath || '')) ?? fallback(name, path);

const parse = (body: unknown): unknown => {
  if (typeof body !== 'string') return body;
  if (!body.trim()) return null;
  try { return JSON.parse(body); } catch { throw new Error(body); }
};
const call = async (cfg: SapApiConfig, payload: Rec) => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const res = await callSapViaProxy({ ...cfg, method: 'POST' }, payload);
  if (res.status < 200 || res.status >= 300) throw new Error(res.body || `SAP returned HTTP ${res.status}`);
  return parse(res.body);
};
const udConfig = () => find(/\/usage_decision\/decision/i, 'QA32 Usage Decision', UD_ENDPOINT);
const rrConfig = () => find(/\/results_recordi?\/record/i, 'QA32 Results Recording', RR_ENDPOINT);

const emptyLot = (): CalibrationLot => ({ plant: '', inspectionLot: '', lotCreatedDate: '', orderNo: '', orderDescription: '', equipmentNo: '', equipmentDescription: '', testEquipment: '', lotStatus: '', completionDate: '', udCode: '', valuation: '', characteristics: [] });

export const parseLotList = (body: unknown): CalibrationLot[] => {
  const p = parse(body);
  const rows = Array.isArray(p) ? p : Object.keys(rec(p)).length ? [p] : [];
  return rows.map(rec).map(r => ({ ...emptyLot(),
    plant: get(r, 'WERKS', 'PLANT'), inspectionLot: get(r, 'PRUEFLOS', 'INSPLOT'), lotCreatedDate: get(r, 'ENSTEHDAT', 'ERSTELDAT', 'LOT_CREATED_DATE'),
    orderNo: get(r, 'AUFNR'), orderDescription: get(r, 'KTEXT', 'ORDER_DESC'), equipmentNo: get(r, 'EQUNR'), equipmentDescription: get(r, 'EQKTX'),
    testEquipment: get(r, 'TEST_EQUIPMENT'), lotStatus: get(r, 'STATUS'),
  })).filter(l => l.inspectionLot);
};

export const parseCharacteristics = (body: unknown): InspectionCharacteristic[] => {
  const root = rec(Array.isArray(parse(body)) ? (parse(body) as unknown[])[0] : parse(body));
  const chars = Array.isArray(root.CHAR) ? root.CHAR : [];
  return chars.map(rec).map(c => ({ number: get(c, 'CHARNO'), characteristics: get(c, 'CHARACTERISTICS'), specifications: get(c, 'SPECIFICATIONS'), inspect: get(c, 'INSPECT'), values: [] }));
};

export interface UdCode { code: string; text: string; valuation: string }
export const parseUdDetail = (body: unknown) => {
  const p = parse(body);
  const r = rec(Array.isArray(p) ? p[0] : p);
  const codes: UdCode[] = (Array.isArray(r.UD_CODES) ? r.UD_CODES : []).map(rec).map(c => ({ code: get(c, 'CODE', 'VCODE', 'UD_CODE'), text: get(c, 'KURZTEXT', 'TEXT', 'DESCRIPTION'), valuation: get(c, 'BEWERTUNG', 'VALUATION') }));
  return { inspectionLot: get(r, 'INSPLOT', 'PRUEFLOS'), orderNo: get(r, 'AUFNR'), equipmentNo: get(r, 'EQUNR'), equipmentDescription: get(r, 'EQKTX'), plant: get(r, 'WERKS'), completionDate: get(r, 'COMPLETION_DATE'), systemDate: get(r, 'SYSTEM_DATE'), udDone: get(r, 'UD_DONE'), codes };
};

export const fetchInspectionLots = async (f: { plant: string; fromDate: string; toDate: string }) => {
  if (!f.plant.trim()) throw new Error('Plant is required.');
  return parseLotList(await call(udConfig(), { LIST: { PLANT: f.plant.trim(), FROM_DATE: f.fromDate, TO_DATE: f.toDate } }));
};
export const fetchLotCharacteristics = async (lot: string, oper = '0010') => parseCharacteristics(await call(rrConfig(), { GET: { INSPLOT: lot, INSPOPER: oper } }));
export const fetchUsageDecisionDetail = async (lot: string) => parseUdDetail(await call(udConfig(), { DETAIL: { INSPLOT: lot } }));
