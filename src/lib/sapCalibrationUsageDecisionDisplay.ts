import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveSapSystem, loadSapConfigs, type SapApiConfig } from './sapConfig';
import { calibrationApiDate, parseLotList } from './sapCalibrationRecording';

export const USAGE_DISPLAY_ENDPOINT = '/dam_cal/usage_display/udd?sap-client=300';
export const USAGE_DISPLAY_CONFIG: SapApiConfig = {
  id: 'calibration-usage-decision-display', name: 'QA32 Usage Decision Display', module: 'Calibration',
  baseUrl: '', endpointPath: USAGE_DISPLAY_ENDPOINT, method: 'POST', authType: 'Basic Auth',
  sapClient: '', timeout: '30000', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  username: '', password: '', status: 'Active', fields: [], bodyRootKey: '',
  bodyTemplate: JSON.stringify({ LIST: { PLANT: '', FROM_DATE: '', TO_DATE: '' } }, null, 2),
};
const matches = (c: SapApiConfig) => c.method.toUpperCase() === 'POST' && c.endpointPath.split('?')[0].replace(/\/$/, '').endsWith('/dam_cal/usage_display/udd');
export const missingUsageDisplayConfigs = (configs: SapApiConfig[]) => configs.some(matches) ? [] : [USAGE_DISPLAY_CONFIG];
export function selectUsageDisplayConfig(configs: SapApiConfig[], system: string) {
  const candidates = configs.filter(matches);
  const active = candidates.filter(c => c.status === 'Active' && (!c.system || c.system === system));
  const scoped = active.filter(c => c.system === system);
  const choices = scoped.length ? scoped : active;
  if (choices.length > 1) throw new Error('Multiple active Usage Decision Display APIs are configured for the selected SAP environment.');
  if (choices.length === 1) return choices[0];
  if (candidates.length) throw new Error('No active Usage Decision Display API is configured for the selected SAP environment.');
  return { ...USAGE_DISPLAY_CONFIG, system };
}
type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => v && typeof v === 'object' && !Array.isArray(v) ? v as Rec : {};
const get = (r: Rec, key: string) => r[Object.keys(r).find(k => k.toUpperCase() === key) ?? key];
const text = (v: unknown) => v == null ? '' : String(v).trim();
export function parseUsageDisplayResponse(body: unknown): unknown {
  let p = body;
  if (typeof p === 'string') {
    try { p = JSON.parse(p); } catch { throw new Error('SAP returned an invalid Usage Decision Display response.'); }
  }
  for (let i = 0; i < 4; i++) {
    const r = rec(p);
    const code = text(get(r, 'STATUS_CODE'));
    if (code === '101') return { STATUS_CODE: 101, INFO: text(get(r, 'INFO')) || 'Data is not available' };
    if ((code && code !== '200') || ['FALSE', 'ERROR', 'FAILED', 'FAILURE'].includes(text(get(r, 'STATUS')).toUpperCase()) || get(r, 'ERROR')) {
      throw new Error(text(get(r, 'INFO') ?? get(r, 'MESSAGE')) || 'Unable to load Usage Decision Display data.');
    }
    const wrapper = ['DATA', 'D', 'RESULTS'].find(k => get(r, k) != null);
    if (!wrapper) return p;
    p = get(r, wrapper);
  }
  throw new Error('SAP returned an unsupported Usage Decision Display response.');
}
export interface UsageDisplayFilters { plant: string; fromDate: string; toDate: string }
export function buildUsageDisplayList(filters: UsageDisplayFilters) {
  if (!filters.plant.trim()) throw new Error('Plant is required.');
  return { LIST: { PLANT: filters.plant.trim(), FROM_DATE: calibrationApiDate(filters.fromDate), TO_DATE: calibrationApiDate(filters.toDate) } };
}
async function read(payload: ReturnType<typeof buildUsageDisplayList> | { DETAIL: { INSPLOT: string } }, system: string) {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  const result = await callSapViaProxy(selectUsageDisplayConfig(loadSapConfigs(), system), payload);
  if (result.status < 200 || result.status >= 300) throw new Error(`Unable to load Usage Decision Display data (HTTP ${result.status}).`);
  return parseUsageDisplayResponse(result.body);
}
export async function fetchUsageDisplayLots(filters: UsageDisplayFilters, system = getActiveSapSystem()) {
  const body = await read(buildUsageDisplayList(filters), system);
  if (text(get(rec(body), 'STATUS_CODE')) === '101') return { lots: [], info: text(get(rec(body), 'INFO')) };
  if (!Array.isArray(body)) throw new Error('SAP did not return an inspection lot list.');
  return { lots: parseLotList(body), info: '' };
}
export function parseUsageDisplayDetail(body: unknown, lot: string) {
  const parsed = parseUsageDisplayResponse(body);
  const root = rec(Array.isArray(parsed) ? parsed[0] : parsed);
  if (text(get(root, 'STATUS_CODE')) === '101') return { detail: null, info: text(get(root, 'INFO')) };
  const identity = text(get(root, 'INSPLOT'));
  if (!identity) throw new Error('SAP did not return an inspection lot identity.');
  if (identity !== lot) throw new Error('SAP returned details for a different inspection lot.');
  return { info: '', detail: {
    inspectionLot: identity, orderNo: text(get(root, 'AUFNR')), equipmentNo: text(get(root, 'EQUNR')),
    equipmentDescription: text(get(root, 'EQKTX')), plant: text(get(root, 'WERKS')),
    udCode: text(get(root, 'UD_MADE_CODE')), valuation: text(get(root, 'UD_MADE_VALUATION_LABEL')),
    completed: text(get(root, 'UD_COMPLETED')), completionDate: text(get(root, 'UD_MADE_DATE')),
  } };
}
export async function fetchUsageDisplayDetail(lot: string, system = getActiveSapSystem()) {
  if (!lot.trim()) throw new Error('Inspection Lot is required.');
  return parseUsageDisplayDetail(await read({ DETAIL: { INSPLOT: lot.trim() } }, system), lot.trim());
}