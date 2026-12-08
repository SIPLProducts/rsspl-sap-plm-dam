import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, type SapApiConfig } from '@/lib/sapConfig';
import type { CalibrationType } from '@/lib/calibrationForms';

// Calibration Certificate API: POST to a /calibration_cer/calibration address (identified by address, not name).
export const CALIBRATION_ENDPOINT = '/dam_form_apis/calibration_cer/calibration?sap-client=300';
const isCalibrationConfig = (c: SapApiConfig) => c.method.toUpperCase() === 'POST' && /\/calibration_cer\/calibration/i.test(c.endpointPath || '');

export const findCalibrationConfig = (configs = getActiveConfigs('POST')): SapApiConfig =>
  configs.find(isCalibrationConfig) ?? ({
    id: 'calibration-certificate', name: 'Calibration Certificate', baseUrl: '', endpointPath: CALIBRATION_ENDPOINT,
    method: 'POST', authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '', connectionModeUrl: '',
    connectionModePassword: '', username: '', password: '', status: 'Active', fields: [], responsePreview: '',
  } as unknown as SapApiConfig);

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? v as Rec : {});
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
// Certificate dates are shown as DD-MM-YYYY.
export const calDate = (v: unknown) => {
  const t = s(v);
  if (/^0{4}-?0{2}-?0{2}$/.test(t)) return '';
  const m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(t);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : t;
};
const date = calDate;
const num = (v: unknown) => (v === null || v === undefined || v === '' ? '' : String(v));

export const calibrationTypeFor = (nomenclature: string): CalibrationType | undefined => {
  const n = nomenclature.toLowerCase();
  const kind = /temp/.test(n) ? 'temperature' : /level/.test(n) ? 'level' : /flow/.test(n) ? 'flow' : /press/.test(n) ? 'pressure' : '';
  if (!kind) return undefined;
  if (/transmitter/.test(n)) return `${kind}-transmitter` as CalibrationType;
  if (/gau?ge/.test(n) && (kind === 'pressure' || kind === 'temperature')) return `${kind}-gauge` as CalibrationType;
  return undefined;
};

/** Maps an SAP calibration reply onto the certificate's screen boxes. */
export const mapCalibrationResponse = (body: unknown, transmitter?: boolean) => {
  let parsed: unknown = body;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch { throw new Error(s(body) || 'SAP returned an empty response'); } }
  const root = rec(Array.isArray(parsed) ? parsed[0] : parsed);
  const head = rec(root.CERTIFICATE_HEADER);
  const eq = rec(root.CALIBRATION_EQUIPMENT);
  if (!s(head.CERTIFICATE_NO) && !s(eq.NOMENCLATURE)) throw new Error(s(root.MESSAGE) || s(root.MSGTXT) || 'No calibration certificate found in SAP for these details');
  const type = calibrationTypeFor(s(eq.NOMENCLATURE));
  const isTx = transmitter ?? (type ? type.endsWith('transmitter') : false);
  const values: Record<string, string> = {
    certNo: s(head.CERTIFICATE_NO), issueDate: date(head.DATE_OF_ISSUE), calDate: date(head.DATE_CALIBRATION),
    validUpto: date(head.VALID_UPTO), plantName: s(head.PLANT_NAME), nomenclature: s(eq.NOMENCLATURE),
    make: s(eq.MAKE_MODEL), service: s(eq.SERVICE), serialNo: s(eq.SERIAL_NO), tagNo: s(eq.TAG_NO), range: s(eq.EQUIPMENT_RANGE),
  };
  (Array.isArray(root.PRT_EQUIPMENT) ? root.PRT_EQUIPMENT : []).forEach((m, i) => {
    const r = rec(m);
    values[`m${i}_nom`] = s(r.NOMENCLATURE); values[`m${i}_make`] = s(r.MAKE_MODEL); values[`m${i}_serial`] = s(r.SERIAL_NO);
    values[`m${i}_cert`] = s(r.CERTIFICATE_NO); values[`m${i}_validity`] = date(r.VALIDITY);
  });
  const readings = (Array.isArray(root.CALIBRATION_READINGS) ? root.CALIBRATION_READINGS : []).map(rec)
    .sort((a, b) => Number(a.SERIAL_NO ?? 0) - Number(b.SERIAL_NO ?? 0));
  readings.forEach((r, i) => {
    const cols = isTx
      ? [r.INPUT_VALUE, r.INPUT_PRESSURE ?? r.INPUT_TEMPERATURE, r.REQUIRED_VALUE, r.OBSERVED_UP, r.OBSERVED_DOWN, r.ERROR_UP, r.ERROR_DOWN]
      : [r.INPUT_PRESSURE ?? r.INPUT_TEMPERATURE ?? r.INPUT_VALUE, r.REQUIRED_VALUE, r.OBSERVED_UP, r.OBSERVED_DOWN, r.ERROR_UP, r.ERROR_DOWN];
    cols.forEach((v, c) => { values[`r${i}_${c}`] = num(v); });
  });
  return { type, values, plant: s(head.PLANT), order: s(head.MAINTENANCE_ORDER), lot: s(head.INSPECTION_LOT) };
};

export const fetchCalibrationCertificate = async (input: { orderType: string; plant: string; order: string; lot: string }) => {
  if (!input.plant.trim() || !input.order.trim() || !input.lot.trim()) throw new Error('Enter Plant, Maintenance Order No and Inspection Lot No');
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = findCalibrationConfig();
  const res = await callSapViaProxy({ ...config, method: 'POST' }, {
    ORDER_TYPE: input.orderType, PLANT: input.plant.trim(), MAINTENANCE_ORDER: input.order.trim(), INSPECTION_LOT: input.lot.trim(),
  });
  if (res.status < 200 || res.status >= 300) throw new Error(res.body || `SAP returned HTTP ${res.status}`);
  return mapCalibrationResponse(res.body);
};
