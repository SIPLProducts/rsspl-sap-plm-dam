import { callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveSapSystem, loadSapConfigs, type SapApiConfig } from './sapConfig';

export const USAGE_CHANGE_ENDPOINT = '/dam_cal/usage_change/udc?sap-client=300';
export const USAGE_CHANGE_CONFIG: SapApiConfig = {
  id: 'calibration-usage-decision-change', name: 'QA32 Usage Decision Change', module: 'Calibration',
  baseUrl: '', endpointPath: USAGE_CHANGE_ENDPOINT, method: 'POST', authType: 'Basic Auth',
  sapClient: '', timeout: '30000', connectionMode: '', connectionModeUrl: '', connectionModePassword: '',
  username: '', password: '', status: 'Active', fields: [], bodyRootKey: '',
  bodyTemplate: JSON.stringify({ DETAIL: { INSPLOT: '' } }, null, 2),
};
const matches = (c: SapApiConfig) => c.method.toUpperCase() === 'POST' && c.endpointPath.split('?')[0].replace(/\/$/, '').endsWith('/dam_cal/usage_change/udc');
export const missingUsageChangeConfigs = (configs: SapApiConfig[]) => configs.some(matches) ? [] : [USAGE_CHANGE_CONFIG];
export function selectUsageChangeConfig(configs: SapApiConfig[], system: string) {
  const candidates = configs.filter(matches);
  const active = candidates.filter(c => c.status === 'Active' && (!c.system || c.system === system));
  const scoped = active.filter(c => c.system === system);
  const choices = scoped.length ? scoped : active;
  if (choices.length > 1) throw new Error('Multiple active Usage Decision Change APIs are configured for the selected SAP environment.');
  if (choices.length === 1) return choices[0];
  if (candidates.length) throw new Error('No active Usage Decision Change API is configured for the selected SAP environment.');
  return { ...USAGE_CHANGE_CONFIG, system };
}
type Rec = Record<string, unknown>;
const record = (value: unknown): Rec => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('SAP returned an invalid Usage Decision Change detail structure.');
  return value as Rec;
};
const get = (r: Rec, key: string) => r[Object.keys(r).find(k => k.toUpperCase() === key) ?? key];
const text = (value: unknown): string => {
  if (value == null) return '';
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') throw new Error('SAP returned an invalid Usage Decision Change field value.');
  return String(value).trim();
};
const field = (r: Rec, key: string) => text(get(r, key));
export function buildUsageChangeDetailPayload(lot: string) {
  if (!lot.trim()) throw new Error('Inspection Lot is required.');
  return { DETAIL: { INSPLOT: lot.trim() } };
}
export function parseUsageChangeDetail(body: unknown, lot: string) {
  let parsed = body;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { throw new Error('SAP returned an invalid Usage Decision Change JSON response.'); }
  }
  for (let depth = 0; depth < 5; depth++) {
    if (Array.isArray(parsed)) {
      if (parsed.length !== 1) throw new Error('SAP did not return one Usage Decision Change detail.');
      parsed = parsed[0];
    }
    const r = record(parsed);
    const status = field(r, 'STATUS').toUpperCase();
    const code = field(r, 'STATUS_CODE');
    const message = field(r, 'INFO') || field(r, 'MESSAGE') || field(r, 'MSGTXT');
    if ((code && !['101', '200'].includes(code)) || ['FALSE', 'ERROR', 'FAILED', 'FAILURE'].includes(status) || field(r, 'SUCCESS').toUpperCase() === 'FALSE' || get(r, 'ERROR')) throw new Error(message || 'SAP could not load Usage Decision Change details.');
    if (code === '101') return { detail: null, codes: [], info: message || 'Data is not available' };
    const wrapper = ['DATA', 'D', 'RESULTS'].find(k => get(r, k) != null);
    if (wrapper) { parsed = get(r, wrapper); continue; }
    const identity = field(r, 'INSPLOT');
    if (!identity) throw new Error(message || 'SAP did not return an inspection lot identity.');
    if (identity !== lot.trim()) throw new Error('SAP returned details for a different inspection lot.');
    const rawCodes = get(r, 'UD_CODES');
    if (rawCodes != null && !Array.isArray(rawCodes)) throw new Error('SAP returned an invalid usage decision code list.');
    const codes = ((rawCodes || []) as unknown[]).map(item => {
      const c = record(item);
      const code = field(c, 'CODE');
      if (!code) throw new Error('SAP returned a usage decision option without a code.');
      return { code, text: field(c, 'DESCRIPTION'), valuation: field(c, 'VALUATION_CODE'), valuationLabel: field(c, 'VALUATION_LABEL') };
    });
    if (new Set(codes.map(c => c.code)).size !== codes.length) throw new Error('SAP returned duplicate usage decision codes.');
    return { info: '', codes, detail: {
      inspectionLot: identity, orderNo: field(r, 'AUFNR'), equipmentNo: field(r, 'EQUNR'), equipmentDescription: field(r, 'EQKTX'), plant: field(r, 'WERKS'),
      lotStatus: field(r, 'STATUS'), udCode: field(r, 'UD_MADE_CODE'), udCodeText: field(r, 'UD_MADE_CODE_TEXT'),
      completionDate: field(r, 'UD_MADE_DATE'), valuation: field(r, 'UD_MADE_VALUATION_LABEL'), valuationCode: field(r, 'UD_MADE_VALUATION'),
      apiCompletionDate: field(r, 'COMPLETION_DATE'), udDone: field(r, 'UD_DONE'), endDate: field(r, 'END_DATE'),
      udCodeGroup: field(r, 'UD_CODE_GROUP'), qualityScore: field(r, 'QUALITY_SCORE'), followupAction: field(r, 'FOLLOWUP_ACTION'), followupActionText: field(r, 'FOLLOWUP_ACTION_TEXT'),
    } };
  }
  throw new Error('SAP returned an unsupported Usage Decision Change response.');
}
export async function fetchUsageChangeDetail(lot: string, system = getActiveSapSystem()) {
  const payload = buildUsageChangeDetailPayload(lot);
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  const result = await callSapViaProxy(selectUsageChangeConfig(loadSapConfigs(), system), payload);
  if (getActiveSapSystem() !== system) throw new Error('SAP environment changed. Get Details again.');
  if (result.status < 200 || result.status >= 300) throw new Error(`Unable to load Usage Decision Change data (HTTP ${result.status}).`);
  return parseUsageChangeDetail(result.body, payload.DETAIL.INSPLOT);
}
