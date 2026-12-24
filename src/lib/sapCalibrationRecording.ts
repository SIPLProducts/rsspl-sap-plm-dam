import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveSapSystem, loadSapConfigs, type SapApiConfig } from '@/lib/sapConfig';
import type { CalibrationLot, InspectionCharacteristic } from '@/components/calibration/calibrationRecordingData';

export const UD_ENDPOINT = '/dam_cal/usage_decision/decision?sap-client=300';
export const RR_ENDPOINT = '/dam_cal/results_recordi/record?sap-client=300';
type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => v && typeof v === 'object' && !Array.isArray(v) ? v as Rec : {};
const text = (v: unknown) => v == null ? '' : String(v).trim();
const value = (r: Rec, key: string) => r[Object.keys(r).find(k => k.toUpperCase() === key) ?? key];
const get = (r: Rec, ...keys: string[]) => keys.map(k => text(value(r, k))).find(Boolean) ?? '';

const defaultConfig = (id: string, name: string, endpointPath: string, body: Rec): SapApiConfig & { description: string } => ({
  id, name, description: name, module: 'Calibration', baseUrl: '', endpointPath, method: 'POST', authType: 'Basic Auth',
  sapClient: '', timeout: '30000', connectionMode: '', connectionModeUrl: '', connectionModePassword: '', username: '', password: '',
  status: 'Active', fields: [], bodyRootKey: '', bodyTemplate: JSON.stringify(body, null, 2),
});
export const CALIBRATION_RECORDING_CONFIGS = [
  defaultConfig('calibration-results-recording', 'QA32 Results Recording', RR_ENDPOINT, { LIST: { PLANT: '', FROM_DATE: '', TO_DATE: '' } }),
  defaultConfig('calibration-usage-decision', 'QA32 Usage Decision', UD_ENDPOINT, { LIST: { PLANT: '', FROM_DATE: '', TO_DATE: '' } }),
];
const matches = (c: Pick<SapApiConfig, 'method' | 'endpointPath'>, endpoint: string) =>
  c.method.toUpperCase() === 'POST' && c.endpointPath.split('?')[0].replace(/\/$/, '').endsWith(endpoint.split('?')[0]);
export const missingCalibrationRecordingConfigs = (configs: SapApiConfig[]) =>
  CALIBRATION_RECORDING_CONFIGS.filter(d => !configs.some(c => matches(c, d.endpointPath)));
export const selectCalibrationRecordingConfig = (configs: SapApiConfig[], endpoint: string, system: string) => {
  const sameAddress = configs.filter(c => matches(c, endpoint));
  const inSystem = sameAddress.filter(c => !system || !c.system || c.system === system);
  const active = inSystem.filter(c => c.status === 'Active');
  const selected = active.find(c => c.system === system) ?? active[0];
  if (selected) return selected;
  if (sameAddress.length) throw new Error('No active Calibration API is configured for the selected SAP environment.');
  const fallback = CALIBRATION_RECORDING_CONFIGS.find(c => c.endpointPath === endpoint);
  if (!fallback) throw new Error('Calibration API is not configured.');
  return { ...fallback, system };
};

const parse = (body: unknown): unknown => {
  let p = body;
  if (typeof p === 'string') {
    if (!p.trim()) return null;
    try { p = JSON.parse(p); } catch { throw new Error('SAP returned an invalid Calibration response.'); }
  }
  for (let i = 0; i < 3; i++) {
    const r = rec(p);
    const status = get(r, 'SUCCESS', 'STATUS').toUpperCase();
    if (['FALSE', 'ERROR', 'FAILURE', 'FAILED'].includes(status) || value(r, 'ERROR')) {
      throw new Error(get(r, 'MESSAGE', 'MSGTXT') || 'SAP could not load Calibration data.');
    }
    const wrapper = ['DATA', 'D', 'RESULTS'].find(k => value(r, k) != null);
    if (!wrapper) break;
    p = value(r, wrapper);
  }
  return p;
};
const detailRecord = (body: unknown) => {
  const p = parse(body);
  const r = rec(Array.isArray(p) ? p[0] : p);
  if (!get(r, 'INSPLOT', 'PRUEFLOS')) throw new Error(get(r, 'MESSAGE', 'MSGTXT') || 'No inspection lot details found in SAP.');
  return r;
};
const call = async (endpoint: string, payload: Rec) => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectCalibrationRecordingConfig(loadSapConfigs(), endpoint, getActiveSapSystem());
  const res = await callSapViaProxy(config, payload);
  if (res.status < 200 || res.status >= 300) throw new Error(`Unable to load Calibration data (HTTP ${res.status}).`);
  return parse(res.body);
};

export const calibrationApiDate = (input: string) => {
  if (!input.trim()) return '';
  const parts = /^(\d{2})-(\d{2})-(\d{4})$/.exec(input.trim());
  const iso = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : input.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error('Enter a valid date in DD-MM-YYYY format.');
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) throw new Error('Enter a valid date in DD-MM-YYYY format.');
  return iso;
};
export const buildCalibrationListPayload = (f: { plant: string; fromDate: string; toDate: string }) => ({
  LIST: { PLANT: f.plant.trim(), FROM_DATE: calibrationApiDate(f.fromDate), TO_DATE: calibrationApiDate(f.toDate) },
});
const emptyLot = (): CalibrationLot => ({ plant: '', inspectionLot: '', lotCreatedDate: '', orderNo: '', orderDescription: '', equipmentNo: '', equipmentDescription: '', testEquipment: '', lotStatus: '', completionDate: '', udCode: '', valuation: '', characteristics: [] });
export const parseLotList = (body: unknown): CalibrationLot[] => {
  const p = parse(body);
  const rows = Array.isArray(p) ? p : Object.keys(rec(p)).length ? [p] : [];
  const mapped = rows.map(rec).map(r => ({ ...emptyLot(),
    plant: get(r, 'WERKS', 'PLANT'), inspectionLot: get(r, 'PRUEFLOS', 'INSPLOT'), lotCreatedDate: get(r, 'ENSTEHDAT', 'ERSTELDAT', 'LOT_CREATED_DATE', 'LOT_CREATED'),
    orderNo: get(r, 'AUFNR'), orderDescription: get(r, 'KTEXT', 'ORDER_DESC'), equipmentNo: get(r, 'EQUNR'), equipmentDescription: get(r, 'EQKTX'),
    testEquipment: get(r, 'TEST_EQUIPMENT'), lotStatus: get(r, 'STATUS'),
  })).filter(l => l.inspectionLot);
  if (!mapped.length && rows.some(r => get(rec(r), 'MESSAGE', 'MSGTXT'))) throw new Error(get(rec(rows[0]), 'MESSAGE', 'MSGTXT'));
  return mapped;
};
export const parseCharacteristics = (body: unknown): InspectionCharacteristic[] => {
  const root = detailRecord(body);
  const chars = value(root, 'CHAR');
  if (!Array.isArray(chars)) throw new Error('SAP did not return inspection characteristics.');
  return chars.map(rec).map(c => ({ number: get(c, 'CHARNO'), characteristics: get(c, 'CHARACTERISTICS'), specifications: get(c, 'SPECIFICATIONS'), inspect: get(c, 'INSPECT'), inspected: get(c, 'INSPECTED'), values: [] }));
};
export interface UdCode { code: string; text: string; valuation: string }
export const parseUdDetail = (body: unknown) => {
  const r = detailRecord(body);
  const rawCodes = value(r, 'UD_CODES');
  const codes: UdCode[] = (Array.isArray(rawCodes) ? rawCodes : []).map(rec).map(c => ({
    code: get(c, 'CODE', 'VCODE', 'UD_CODE'), text: get(c, 'KURZTEXT', 'TEXT', 'DESCRIPTION'), valuation: get(c, 'BEWERTUNG', 'VALUATION'),
  })).filter(c => c.code);
  return { inspectionLot: get(r, 'INSPLOT', 'PRUEFLOS'), orderNo: get(r, 'AUFNR'), equipmentNo: get(r, 'EQUNR'), equipmentDescription: get(r, 'EQKTX'), plant: get(r, 'WERKS'), completionDate: get(r, 'COMPLETION_DATE'), systemDate: get(r, 'SYSTEM_DATE'), udDone: get(r, 'UD_DONE'), udCode: get(r, 'UD_CODE', 'VCODE'), valuation: get(r, 'VALUATION', 'BEWERTUNG'), codes,
    unmappedCodes: Array.isArray(rawCodes) && rawCodes.length > codes.length,
  };
};
export const fetchInspectionLots = async (f: { plant: string; fromDate: string; toDate: string }) => {
  if (!f.plant.trim()) throw new Error('Plant is required.');
  return parseLotList(await call(UD_ENDPOINT, buildRecordingListPayload(f)));
};
/** Results Recording LIST: same LIST shape, but SAP expects DD-MM-YYYY dates. */
export const buildRecordingListPayload = (f: { plant: string; fromDate: string; toDate: string }) => {
  const dmy = (d: string) => { const iso = calibrationApiDate(d); return iso ? iso.split('-').reverse().join('-') : ''; };
  return { LIST: { PLANT: f.plant.trim(), FROM_DATE: dmy(f.fromDate), TO_DATE: dmy(f.toDate) } };
};
export const fetchRecordingLots = async (f: { plant: string; fromDate: string; toDate: string }) => {
  if (!f.plant.trim()) throw new Error('Plant is required.');
  return parseLotList(await call(RR_ENDPOINT, buildRecordingListPayload(f)));
};
export const fetchLotCharacteristics = async (lot: string, oper = '0010') => {
  if (!lot.trim() || !oper.trim()) throw new Error('Inspection Lot and Inspection Operation are required.');
  const response = await call(RR_ENDPOINT, { GET: { INSPLOT: lot.trim(), INSPOPER: oper.trim() } });
  const root = detailRecord(response);
  if (get(root, 'INSPLOT') !== lot.trim() || get(root, 'INSPOPER') !== oper.trim()) throw new Error('SAP returned details for a different inspection lot or operation.');
  const values = value(root, 'RESVAL');
  const characteristics = parseCharacteristics(response);
  const recorded = (Array.isArray(values) && values.length > 0) || characteristics.some(c => Number(c.inspected) > 0);
  if (!recorded) return characteristics;
  // RESVAL's response layout is not the Save layout. Read each characteristic's
  // documented UNITS instead, retaining SAP's numeric result IDs for updates.
  const loaded: InspectionCharacteristic[] = [];
  for (const characteristic of characteristics) {
    const units = await fetchCharacteristicSplit(lot.trim(), characteristic.number);
    if (units.some(u => !/^\d+$/.test(u.number)) || new Set(units.map(u => Number(u.number))).size !== units.length) {
      throw new Error(`SAP returned missing or duplicate result numbers for characteristic ${characteristic.number}. Existing measurements cannot be edited safely.`);
    }
    loaded.push({ ...characteristic, values: units.map(u => ({ ...u, measuredValue: u.measuredValue || u.originalValue })) });
  }
  if (!loaded.some(c => c.values.length)) throw new Error('SAP returned recorded results but no inspection units. Existing measurements could not be loaded.');
  return loaded;
};
export const fetchUsageDecisionDetail = async (lot: string) => {
  const d = parseUdDetail(await call(UD_ENDPOINT, { DETAIL: { INSPLOT: lot.trim() } }));
  if (d.inspectionLot !== lot.trim()) throw new Error('SAP returned details for a different inspection lot.');
  return d;
};

export interface CalibrationTestEquipment { category: string; equipmentNo: string; quantity: string; unit: string; description: string }
export const fetchTestEquipment = async (lot: string, operation: string): Promise<CalibrationTestEquipment[]> => {
  if (!lot.trim() || !operation.trim()) throw new Error('Inspection Lot and Inspection Operation are required.');
  const root = rec(await call(RR_ENDPOINT, { TEST_EQUIPMENT: { INSPLOT: lot.trim(), INSPOPER: operation.trim() } }));
  const status = get(root, 'STATUS_CODE');
  if (status && !/^2\d\d$/.test(status)) throw new Error(get(root, 'MESSAGE', 'MSGTXT', 'INFO') || 'SAP could not load test equipment.');
  if (get(root, 'INSPLOT') !== lot.trim()) throw new Error('SAP returned test equipment for a different inspection lot.');
  const returnedOperation = get(root, 'INSPOPER');
  if (returnedOperation && returnedOperation !== operation.trim()) throw new Error('SAP returned test equipment for a different inspection operation.');
  const items = value(root, 'ITEMS');
  if (!Array.isArray(items)) throw new Error(get(root, 'MESSAGE', 'MSGTXT', 'INFO') || 'SAP did not return a test equipment list.');
  return items.map(rec).map(item => ({ category: get(item, 'CAT'), equipmentNo: get(item, 'PRT'), quantity: get(item, 'QUANTITY'), unit: get(item, 'UNIT'), description: get(item, 'DESCRIPTION') }));
};

/** Results Recording SPLIT: one characteristic's inspection units for the selected lot. */
export const fetchCharacteristicSplit = async (lot: string, charNo: string): Promise<InspectionCharacteristic['values']> => {
  if (!lot.trim() || !charNo.trim()) throw new Error('Inspection Lot and Char No are required.');
  const root = rec(await call(RR_ENDPOINT, { SPLIT: { INSPLOT: lot.trim(), CHARNO: charNo.trim() } }));
  const status = get(root, 'STATUS_CODE');
  if (status && !/^2\d\d$/.test(status)) throw new Error(get(root, 'MESSAGE', 'MSGTXT', 'INFO') || 'SAP could not load inspection units.');
  if (get(root, 'INSPLOT') !== lot.trim()) throw new Error('SAP returned units for a different inspection lot.');
  const returnedChar = get(root, 'CHARNO');
  if (returnedChar && returnedChar.replace(/^0+/, '') !== charNo.trim().replace(/^0+/, '')) throw new Error('SAP returned units for a different characteristic.');
  const units = value(root, 'UNITS');
  if (!Array.isArray(units)) throw new Error(get(root, 'MESSAGE', 'MSGTXT', 'INFO') || 'SAP did not return inspection units.');
  return units.map(rec).map(u => ({ number: get(u, 'NO'), measuredValue: get(u, 'MEASURED_VALUE'), originalValue: get(u, 'ORIGINAL_VALUE'),
    ...(value(root, 'LOWER_LIMIT') != null ? { lowerLimit: get(root, 'LOWER_LIMIT') } : {}),
    ...(value(root, 'UPPER_LIMIT') != null ? { upperLimit: get(root, 'UPPER_LIMIT') } : {}),
    valuation: get(u, 'VALUATION'), unit: get(u, 'INSP_UNIT_NO'), description: get(u, 'INSP_DESCRIPTION') }));
};

const pad4 = (v: string) => /^\d+$/.test(v.trim()) ? v.trim().padStart(4, '0') : v.trim();
/** Results Recording Save body: one RESVAL row per inspection unit that has a measured value. */
export const buildRecordingSavePayload = (lot: string, operation: string, chars: InspectionCharacteristic[]) => ({
  INSPLOT: lot.trim(), INSPOPER: operation.trim(),
  RESVAL: chars.flatMap(c => c.values.filter(v => v.measuredValue.trim()).map(v => ({
    INSPCHAR: pad4(c.number), RES_NO: pad4(v.number), ORIGINAL_INPUT: v.measuredValue.trim(),
    RES_VALUAT: v.valuation, EXT_NO: v.unit, REMARK: v.description,
  }))),
});
const writeResult = async (payload: Rec, fallback: string, endpoint = RR_ENDPOINT) => {
  const root = rec(await call(endpoint, payload));
  const code = get(root, 'STATUS_CODE');
  const msg = get(root, 'MESSAGE', 'MSGTXT', 'INFO');
  if (code !== '200') throw new Error(msg || fallback);
  return msg;
};
export const saveRecordingResults = async (lot: string, operation: string, chars: InspectionCharacteristic[]) => {
  const payload = buildRecordingSavePayload(lot, operation, chars);
  if (!payload.INSPLOT) throw new Error('Select an inspection lot first.');
  if (!payload.RESVAL.length) throw new Error('Enter at least one measured value before saving.');
  return (await writeResult(payload, 'SAP did not confirm the results were recorded.')) || 'Results recording is successful';
};
export const submitRecordingLot = async (lot: string, operation: string) => {
  if (!lot.trim()) throw new Error('Select an inspection lot first.');
  return (await writeResult({ INSPLOT: lot.trim(), INSPOPER: operation.trim(), INSPSTAT: 'C' }, 'SAP did not confirm the lot was submitted.')) || 'Lot submitted successfully';
};

/** Usage Decision SAVE: makes the decision; COMPLETION_DATE is sent as YYYY-MM-DD (today when blank). */
export const buildUsageDecisionSavePayload = (lot: string, udCode: string, completionDate: string, today = new Date()) => {
  const iso = calibrationApiDate(completionDate) || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return { SAVE: { INSPLOT: lot.trim(), UD_CODE: udCode.trim(), COMPLETION_DATE: iso } };
};
export const saveUsageDecision = async (lot: string, udCode: string, completionDate: string) => {
  if (!lot.trim()) throw new Error('Select an inspection lot first.');
  if (!udCode.trim()) throw new Error('Select a UD Code before saving.');
  return (await writeResult(buildUsageDecisionSavePayload(lot, udCode, completionDate), 'SAP did not confirm the usage decision was saved.', UD_ENDPOINT)) || 'Usage decision saved';
};
export const submitUsageDecision = async (lot: string) => {
  if (!lot.trim()) throw new Error('Select an inspection lot first.');
  return (await writeResult({ SUBMIT: { INSPLOT: lot.trim() } }, 'SAP did not confirm the usage decision was submitted.', UD_ENDPOINT)) || 'Usage decision submitted';
};

/** Usage Decision UD Submit: records the selected UD Code and Completion Date, then releases the lot. */
export const submitUsageDecisionWithSave = async (lot: string, udCode: string, completionDate: string) => {
  await saveUsageDecision(lot, udCode, completionDate);
  return submitUsageDecision(lot);
};
