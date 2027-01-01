import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveSapSystem, loadSapConfigs, type SapApiConfig } from './sapConfig';
import { calibrationApiDate, parseLotList } from './sapCalibrationRecording';
import type { InspectionCharacteristic } from '@/components/calibration/calibrationRecordingData';

export const RECORDING_DISPLAY_ENDPOINT = '/dam_cal/lot_display/det?sap-client=300';
export const RECORDING_DISPLAY_CONFIG: SapApiConfig = {
  id: 'calibration-results-recording-display', name: 'QA32 Results Recording Display', module: 'Calibration',
  baseUrl: '', endpointPath: RECORDING_DISPLAY_ENDPOINT, method: 'POST', authType: 'Basic Auth',
  sapClient: '', timeout: '30000', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  username: '', password: '', status: 'Active', fields: [], bodyRootKey: '',
  bodyTemplate: JSON.stringify({ LIST: { PLANT: '', FROM_DATE: '', TO_DATE: '', INSPECTION_TYPE: '14' } }, null, 2),
};
const matches = (c: SapApiConfig) => c.method.toUpperCase() === 'POST' && c.endpointPath.split('?')[0].replace(/\/$/, '').endsWith('/dam_cal/lot_display/det');
export const missingRecordingDisplayConfigs = (configs: SapApiConfig[]) => configs.some(matches) ? [] : [RECORDING_DISPLAY_CONFIG];
export function selectRecordingDisplayConfig(configs: SapApiConfig[], system: string) {
  const candidates = configs.filter(matches);
  const active = candidates.filter(c => c.status === 'Active' && (!c.system || c.system === system));
  const scoped = active.filter(c => c.system === system);
  const choices = scoped.length ? scoped : active;
  if (choices.length > 1) throw new Error('Multiple active Results Recording Display APIs are configured for the selected SAP environment.');
  if (choices.length === 1) return choices[0];
  if (candidates.length) throw new Error('No active Results Recording Display API is configured for the selected SAP environment.');
  return { ...RECORDING_DISPLAY_CONFIG, system };
}
type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => v && typeof v === 'object' && !Array.isArray(v) ? v as Rec : {};
const get = (r: Rec, key: string) => r[Object.keys(r).find(k => k.toUpperCase() === key) ?? key];
const text = (v: unknown) => v == null ? '' : String(v).trim();
export function parseRecordingDisplayResponse(body: unknown): unknown {
  let p = body;
  if (typeof p === 'string') {
    try { p = JSON.parse(p); } catch { throw new Error('SAP returned an invalid Results Recording Display response.'); }
  }
  for (let i = 0; i < 4; i++) {
    const r = rec(p);
    const code = text(get(r, 'STATUS_CODE'));
    if (code === '101') return { STATUS_CODE: 101, INFO: text(get(r, 'INFO')) || 'Data is not available' };
    if ((code && code !== '200') || ['FALSE', 'ERROR', 'FAILED', 'FAILURE'].includes(text(get(r, 'STATUS')).toUpperCase()) || get(r, 'ERROR')) {
      throw new Error(text(get(r, 'INFO') ?? get(r, 'MESSAGE')) || 'Unable to load Results Recording Display data.');
    }
    const wrapper = ['DATA', 'D', 'RESULTS'].find(k => get(r, k) != null);
    if (!wrapper) return p;
    p = get(r, wrapper);
  }
  throw new Error('SAP returned an unsupported Results Recording Display response.');
}
export interface RecordingDisplayFilters { plant: string; fromDate: string; toDate: string; inspectionType: string }
export function buildRecordingDisplayList(filters: RecordingDisplayFilters) {
  if (!filters.plant.trim()) throw new Error('Plant is required.');
  return { LIST: { PLANT: filters.plant.trim(), FROM_DATE: calibrationApiDate(filters.fromDate), TO_DATE: calibrationApiDate(filters.toDate), INSPECTION_TYPE: filters.inspectionType.trim() } };
}
async function read(payload: { LIST: ReturnType<typeof buildRecordingDisplayList>['LIST'] } | { GET: { INSPLOT: string } }, system: string) {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  const result = await callSapViaProxy(selectRecordingDisplayConfig(loadSapConfigs(), system), payload);
  if (result.status < 200 || result.status >= 300) throw new Error(`Unable to load Results Recording Display data (HTTP ${result.status}).`);
  return parseRecordingDisplayResponse(result.body);
}
export async function fetchRecordingDisplayLots(filters: RecordingDisplayFilters, system = getActiveSapSystem()) {
  const body = await read(buildRecordingDisplayList(filters), system);
  if (text(get(rec(body), 'STATUS_CODE')) === '101') return { lots: [], info: text(get(rec(body), 'INFO')) };
  return { lots: parseLotList(body), info: '' };
}
export function parseRecordingDisplayCharacteristics(body: unknown, lot: string): { characteristics: InspectionCharacteristic[]; info: string } {
  const parsed = parseRecordingDisplayResponse(body);
  const root = rec(Array.isArray(parsed) ? parsed[0] : parsed);
  if (text(get(root, 'STATUS_CODE')) === '101') return { characteristics: [], info: text(get(root, 'INFO')) };
  const identity = text(get(root, 'INSPLOT') ?? get(root, 'PRUEFLOS'));
  if (identity && identity !== lot) throw new Error('SAP returned details for a different inspection lot.');
  const chars = get(root, 'CHAR');
  if (!Array.isArray(chars)) throw new Error('SAP did not return inspection characteristics.');
  return { info: '', characteristics: chars.map(rec).map(c => {
    const units = get(c, 'UNITS');
    return { number: text(get(c, 'CHARNO')), characteristics: text(get(c, 'CHARACTERISTICS')), specifications: text(get(c, 'SPECIFICATIONS')),
      inspect: text(get(c, 'INSPECT')), inspected: text(get(c, 'INSPECTED')), values: (Array.isArray(units) ? units : []).map(rec).map(u => {
        const original = text(get(u, 'ORIGINAL_VALUE'));
        const measured = original || text(get(u, 'MEASURED_VALUE'));
        const direction = text(get(u, 'INSP_UNIT_NO'));
        return { number: text(get(u, 'NO')), unit: direction, description: text(get(u, 'INSP_DESCRIPTION')),
          originalValue: original, measuredValue: measured, valuation: text(get(u, 'VALUATION')),
          ...(get(c, 'LOWER_LIMIT') != null ? { lowerLimit: text(get(c, 'LOWER_LIMIT')) } : {}),
          ...(get(c, 'UPPER_LIMIT') != null ? { upperLimit: text(get(c, 'UPPER_LIMIT')) } : {}),
          ...(get(u, 'LOWER_LIMIT') != null ? { lowerLimit: text(get(u, 'LOWER_LIMIT')) } : {}),
          ...(get(u, 'UPPER_LIMIT') != null ? { upperLimit: text(get(u, 'UPPER_LIMIT')) } : {}) };
      }) };
  }) };
}
export async function fetchRecordingDisplayCharacteristics(lot: string, system = getActiveSapSystem()) {
  if (!lot.trim()) throw new Error('Inspection Lot is required.');
  return parseRecordingDisplayCharacteristics(await read({ GET: { INSPLOT: lot.trim() } }, system), lot.trim());
}
/** Change-only direct lookup: retain header metadata from the same GET, never issue LIST. */
export async function fetchRecordingChangeLot(lot: string, system = getActiveSapSystem()) {
  const selectedLot = lot.trim();
  if (!selectedLot) throw new Error('Inspection Lot is required.');
  const body = await read({ GET: { INSPLOT: selectedLot } }, system);
  const result = parseRecordingDisplayCharacteristics(body, selectedLot);
  if (text(get(rec(body), 'STATUS_CODE')) === '101') return { ...result, lots: [] };
  const lots = parseLotList(body);
  if (lots.length !== 1 || lots[0].inspectionLot !== selectedLot) throw new Error('SAP did not return the selected inspection lot.');
  return { ...result, lots };
}