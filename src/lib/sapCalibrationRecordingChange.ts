import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveSapSystem, loadSapConfigs, type SapApiConfig } from './sapConfig';
import type { CalibrationLot, InspectionCharacteristic } from '@/components/calibration/calibrationRecordingData';

export const RECORDING_CHANGE_ENDPOINT = '/dam_cal/results_change/rrc?sap-client=300';
export const RECORDING_CHANGE_CONFIG: SapApiConfig = {
  id: 'calibration-results-recording-change', name: 'QA32 Results Recording Change', module: 'Calibration',
  baseUrl: '', endpointPath: RECORDING_CHANGE_ENDPOINT, method: 'POST', authType: 'Basic Auth', sapClient: '',
  timeout: '30000', connectionMode: '', connectionModeUrl: '', connectionModePassword: '', username: '', password: '',
  status: 'Active', fields: [], bodyRootKey: '', bodyTemplate: JSON.stringify({ GET: { INSPLOT: '' } }),
};
type Rec = Record<string, unknown>;
const record = (v: unknown): Rec => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('SAP returned invalid Result Recording Change details.');
  return v as Rec;
};
const get = (r: Rec, key: string) => r[Object.keys(r).find(k => k.toUpperCase() === key) ?? key];
const text = (v: unknown): string => {
  if (v == null) return '';
  if (!['string', 'number', 'boolean'].includes(typeof v)) throw new Error('SAP returned an invalid Result Recording Change field.');
  return String(v).trim();
};
const field = (r: Rec, k: string) => text(get(r, k));
const message = (r: Rec) => field(r, 'INFO') || field(r, 'MESSAGE') || field(r, 'MSGTXT');
const identity = (v: string) => {
  if (!/^\d+$/.test(v)) throw new Error('SAP returned a missing or invalid characteristic/result number.');
  return v.replace(/^0+/, '') || '0';
};
const list = (v: unknown): Rec[] => {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new Error('SAP returned an invalid inspection values list.');
  return v.map(record);
};
export interface RecordingChangeCharacteristic extends InspectionCharacteristic {
  accept: boolean; reject: boolean; evaluation: string; status: string; locked: boolean; result: string; defectClass: string;
}
export function selectRecordingChangeConfig(configs: SapApiConfig[], system: string) {
  const endpoint = configs.filter(c => c.method.toUpperCase() === 'POST' && c.endpointPath.split('?')[0].replace(/\/$/, '').endsWith('/dam_cal/results_change/rrc'));
  const scoped = endpoint.filter(c => !c.system || c.system === system);
  const actions = scoped.filter(c => { try { return Object.keys(JSON.parse(c.bodyTemplate || '{}')).some(k => k.toUpperCase() === 'GET'); } catch { return false; } });
  const candidates = actions.length ? actions : scoped.filter(c => { try { return !Object.keys(JSON.parse(c.bodyTemplate || '{}')).some(k => ['SUBMIT', 'SAVE', 'REOPEN_CHAR', 'CLOSE_CHAR', 'RESVAL', 'INSPSTAT'].includes(k.toUpperCase())); } catch { return false; } });
  const active = candidates.filter(c => c.status === 'Active');
  const exact = active.filter(c => c.system === system);
  const choices = exact.length ? exact : active;
  if (choices.length > 1) throw new Error('Multiple active Result Recording Change fetch APIs are configured for the selected SAP environment.');
  if (choices.length === 1) return choices[0];
  if (endpoint.length) throw new Error('No active Result Recording Change fetch API is configured for the selected SAP environment.');
  return { ...RECORDING_CHANGE_CONFIG, system };
}
function reply(body: unknown): Rec {
  let parsed = body;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch { throw new Error('SAP returned invalid Result Recording Change JSON.'); } }
  for (let depth = 0; depth < 5; depth++) {
    if (Array.isArray(parsed) && parsed.length === 1) parsed = parsed[0];
    const r = record(parsed);
    const code = field(r, 'STATUS_CODE');
    if ((code && code !== '200') || get(r, 'ERROR') || ['FALSE', 'ERROR', 'FAILED', 'FAILURE'].includes(field(r, 'STATUS').toUpperCase()) || field(r, 'SUCCESS').toUpperCase() === 'FALSE') throw new Error(message(r) || 'SAP could not load inspection lot details.');
    const wrapper = ['DATA', 'D', 'RESULTS'].find(k => get(r, k) != null);
    if (!wrapper) return r;
    parsed = get(r, wrapper);
  }
  throw new Error('SAP returned an unsupported Result Recording Change response.');
}
const sameValue = (a: string, b: string) => a === b || (a !== '' && b !== '' && Number.isFinite(Number(a)) && Number.isFinite(Number(b)) && Number(a) === Number(b));
export function parseRecordingChangeDetail(body: unknown, lot: string) {
  const r = reply(body);
  if (field(r, 'INSPLOT') !== lot.trim()) throw new Error('SAP did not return the selected inspection lot.');
  if (!Array.isArray(get(r, 'CHAR'))) throw new Error('SAP did not return inspection characteristics.');
  const saved = new Map<string, Rec>();
  for (const v of list(get(r, 'RESVAL'))) {
    const key = `${identity(field(v, 'INSPCHAR'))}:${identity(field(v, 'RES_NO'))}`;
    if (saved.has(key)) throw new Error('SAP returned duplicate saved result identities.');
    saved.set(key, v);
  }
  const seenChars = new Set<string>();
  const matched = new Set<string>();
  const characteristics: RecordingChangeCharacteristic[] = list(get(r, 'CHAR')).map(c => {
    const number = field(c, 'CHARNO'); const id = identity(number);
    if (seenChars.has(id)) throw new Error('SAP returned duplicate characteristic identities.');
    seenChars.add(id);
    const seenUnits = new Set<string>();
    const values = list(get(c, 'UNITS')).map(u => {
      const unitNumber = field(u, 'NO'); const unitId = identity(unitNumber); const key = `${id}:${unitId}`;
      if (seenUnits.has(unitId)) throw new Error('SAP returned duplicate inspection unit identities.');
      seenUnits.add(unitId);
      const res = saved.get(key); if (res) matched.add(key);
      const measured = get(u, 'MEASURED_VALUE') != null ? field(u, 'MEASURED_VALUE') : res ? field(res, 'ORIGINAL_INPUT') || field(res, 'RES_VALUE') : field(u, 'ORIGINAL_VALUE');
      const savedValue = res ? field(res, 'ORIGINAL_INPUT') || field(res, 'RES_VALUE') : '';
      const valuation = get(u, 'VALUATION') != null ? field(u, 'VALUATION') : res ? field(res, 'RES_VALUAT') : '';
      if (res && ((savedValue && !sameValue(measured, savedValue)) || (field(res, 'RES_VALUAT') && valuation !== field(res, 'RES_VALUAT')))) throw new Error('SAP returned conflicting inspection values for the same result identity.');
      return { number: unitNumber, measuredValue: measured, originalValue: field(u, 'ORIGINAL_VALUE'), valuation, unit: field(u, 'INSP_UNIT_NO'), description: field(u, 'INSP_DESCRIPTION'),
        ...(get(c, 'LOWER_LIMIT') != null ? { lowerLimit: field(c, 'LOWER_LIMIT') } : {}), ...(get(c, 'UPPER_LIMIT') != null ? { upperLimit: field(c, 'UPPER_LIMIT') } : {}),
        ...(get(u, 'LOWER_LIMIT') != null ? { lowerLimit: field(u, 'LOWER_LIMIT') } : {}), ...(get(u, 'UPPER_LIMIT') != null ? { upperLimit: field(u, 'UPPER_LIMIT') } : {}) };
    });
    return { number, characteristics: field(c, 'CHARACTERISTICS'), specifications: field(c, 'SPECIFICATIONS'), inspect: field(c, 'INSPECT'), inspected: field(c, 'INSPECTED'), values,
      accept: field(c, 'ACCEPT') === 'X', reject: field(c, 'REJECT') === 'X', evaluation: field(c, 'EVALUATION') || field(c, 'VALUATION'), status: field(c, 'STATUS'), locked: field(c, 'LOCKED') === 'X', result: field(c, 'RESULT'), defectClass: field(c, 'DEFECT_CLASS') };
  });
  if ([...saved.keys()].some(key => !matched.has(key))) throw new Error('SAP returned saved results without matching inspection units.');
  const header: CalibrationLot = { plant: field(r, 'WERKS'), inspectionLot: field(r, 'INSPLOT'), lotCreatedDate: field(r, 'LOT_CREATED'), orderNo: field(r, 'AUFNR'), orderDescription: field(r, 'AUFTEXT'), equipmentNo: field(r, 'EQUNR'), equipmentDescription: field(r, 'EQKTX'), lotStatus: field(r, 'STATUS'), testEquipment: '', completionDate: '', udCode: '', valuation: '', characteristics: [] };
  return { lots: [header], characteristics, operation: field(r, 'INSPOPER'), activity: field(r, 'ACTIVITY'), submitted: field(r, 'SUBMITTED') === 'X', editable: field(r, 'EDITABLE') === 'X', info: '', message: message(r) || 'Inspection lot details loaded.' };
}
export async function fetchRecordingChangeDetail(lot: string, system = getActiveSapSystem()) {
  const selectedLot = lot.trim();
  if (!selectedLot) throw new Error('Inspection Lot is required.');
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  const result = await callSapViaProxy(selectRecordingChangeConfig(loadSapConfigs(), system), { GET: { INSPLOT: selectedLot } });
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  if (result.status < 200 || result.status >= 300) {
    let msg = ''; try { msg = message(reply(result.body)); } catch (error) { msg = error instanceof Error ? error.message : ''; }
    throw new Error(msg || `Unable to load inspection lot details (HTTP ${result.status}).`);
  }
  return parseRecordingChangeDetail(result.body, selectedLot);
}

export const recordingChangeValueKey = (characteristic: string, result: string) => `${identity(characteristic.trim())}:${identity(result.trim())}`;
export function buildRecordingChangeSavePayload(lot: string, operation: string, rows: RecordingChangeCharacteristic[], drafts: Record<string, string>, editable: boolean) {
  if (!lot.trim()) throw new Error('Select an inspection lot first.');
  if (!editable) throw new Error('This inspection lot is not editable.');
  if (!operation.trim()) throw new Error('SAP did not return an inspection operation. Get Details again.');
  const seen = new Set<string>();
  const chars = new Set<string>();
  const RESVAL = rows.flatMap(row => {
    const char = identity(row.number.trim());
    if (chars.has(char)) throw new Error('SAP returned duplicate characteristic identities.');
    chars.add(char);
    return row.values.flatMap(unit => {
      const key = recordingChangeValueKey(row.number, unit.number);
      if (seen.has(key)) throw new Error('SAP returned duplicate result identities.');
      seen.add(key);
      if (drafts[key] === undefined || drafts[key] === unit.measuredValue) return [];
      if (row.locked) throw new Error('A changed characteristic is locked. Get Details again.');
      const value = drafts[key].trim();
      if (!value) throw new Error('Changed Measured Values cannot be blank.');
      return [{ INSPCHAR: row.number.trim().padStart(4, '0'), RES_NO: unit.number.trim().padStart(4, '0'), ORIGINAL_INPUT: value, RES_VALUE: value }];
    });
  });
  if (Object.keys(drafts).some(key => !seen.has(key))) throw new Error('A changed result no longer matches the loaded inspection lot. Get Details again.');
  if (!RESVAL.length) throw new Error('Change at least one Measured Value before saving.');
  return { INSPLOT: lot.trim(), INSPOPER: operation.trim(), RESVAL };
}
export function selectRecordingChangeSaveConfig(configs: SapApiConfig[], system: string) {
  const candidates = configs.filter(c => c.method.toUpperCase() === 'POST' && c.endpointPath.split('?')[0].replace(/\/$/, '').endsWith('/dam_cal/results_change/rrc'))
    .filter(c => { try { return Object.keys(JSON.parse(c.bodyTemplate || '{}')).some(k => k.toUpperCase() === 'RESVAL'); } catch { return false; } });
  if (!candidates.length) return selectRecordingChangeConfig(configs, system);
  const active = candidates.filter(c => c.status === 'Active' && (!c.system || c.system === system));
  const exact = active.filter(c => c.system === system);
  const choices = exact.length ? exact : active;
  if (choices.length > 1) throw new Error('Multiple active Result Recording Change Save APIs are configured for the selected SAP environment.');
  if (!choices.length) throw new Error('No active Result Recording Change Save API is configured for the selected SAP environment.');
  return choices[0];
}
export function parseRecordingChangeSaveResponse(body: unknown) {
  const r = reply(body);
  if (field(r, 'STATUS_CODE') !== '200') throw new Error(message(r) || 'SAP did not confirm the results were recorded. Verify the lot before saving again.');
  return message(r) || 'Results recording is successful';
}
export async function saveRecordingChangeResults(payload: ReturnType<typeof buildRecordingChangeSavePayload>, system: string) {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  const result = await callSapViaProxy(selectRecordingChangeSaveConfig(loadSapConfigs(), system), payload);
  if (result.status < 200 || result.status >= 300) {
    let msg = '';
    try { msg = message(reply(result.body)); } catch (error) { msg = error instanceof Error ? error.message : ''; }
    throw new Error(msg || `Save was not confirmed (HTTP ${result.status}). Verify the lot before saving again.`);
  }
  return parseRecordingChangeSaveResponse(result.body);
}
