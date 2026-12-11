import { hasListTemplate } from '@/lib/sapMeasuringDocumentList';
import { hasGetDataTemplate } from '@/lib/sapMeasuringPointFetch';
import { isMeasuringEquipmentPointsConfig } from '@/lib/sapMeasuringEquipmentPoints';
import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

export const MEASURING_DOCUMENT_DISPLAY_CONFIGS = [{
  id: 'md-display', name: 'Measuring Document Display', description: 'Display a Measurement Document',
  module: 'Measuring Document', baseUrl: '', endpointPath: '/dam/mes_document/doc?sap-client=300', method: 'GET',
  authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
  status: 'Active' as const, username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
  fields: [], bodyRootKey: '',
  bodyTemplate: JSON.stringify({ MEASDOC: '' }, null, 2),
}];

const isDisplayAddress = (c: { endpointPath?: string; method?: string; bodyTemplate?: string; name?: string }) =>
  String(c.method).toUpperCase() === 'GET' && /\/mes_document\/doc/i.test(String(c.endpointPath ?? '')) && !hasGetDataTemplate(c) && !isMeasuringEquipmentPointsConfig(c) && !hasListTemplate(c);

export const missingMeasuringDocumentDisplayConfigs = (existing: Array<{ endpointPath?: string; method?: string; bodyTemplate?: string }>) =>
  existing.some(isDisplayAddress) ? [] : MEASURING_DOCUMENT_DISPLAY_CONFIGS;

const hasDisplayWrapper = (c: { bodyTemplate?: string }) => {
  try { const b = JSON.parse(String(c.bodyTemplate ?? '')); return !!b && typeof b === 'object' && Object.keys(b).some(k => k.toUpperCase() === 'DISPLAY' && b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])); } catch { return false; }
};

export const selectMeasuringDocumentDisplayConfig = (configs: SapApiConfig[], system: string) => {
  const matches = configs.filter(c => c.status === 'Active' && isDisplayAddress(c) && (!system || !c.system || c.system === system));
  return matches.find(hasDisplayWrapper) ?? matches[0];
};

const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};

export const buildMeasuringDocumentDisplayPayload = (config: SapApiConfig, measDoc: string) => {
  let base: Record<string, unknown> = {};
  try { base = { ...record(buildRequestBody(config)) }; } catch { base = {}; }
  const wrap = Object.keys(base).find(k => k.toUpperCase() === 'DISPLAY' && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]));
  const target = wrap ? { ...record(base[wrap]) } : base;
  const key = Object.keys(target).find(k => k.toUpperCase() === 'MEASDOC') ?? 'MEASDOC';
  target[key] = measDoc.trim();
  if (wrap) base[wrap] = target;
  return base;
};

export type MeasuringDocumentDetail = {
  point: string; position: string; description: string; equipment: string; equipmentText: string;
  date: string; time: string; characteristic: string; unit: string; counter: string; difference: string; readBy: string;
  desiri: string; targetValue: string; reading: string; totalCounter: string;
};
export type MeasuringDocumentDisplayResult = { found: boolean; message: string; detail: MeasuringDocumentDetail | null };

const toDisplayDate = (d: string) => {
  const m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(d);
  if (!m || /^0+$/.test(m[1])) return '';
  return `${m[3]}.${m[2]}.${m[1]}`;
};

export const parseMeasuringDocumentDisplay = (body: unknown): MeasuringDocumentDisplayResult => {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    if (!body.trim()) return { found: false, message: 'SAP returned an empty reply.', detail: null };
    try { parsed = JSON.parse(body); } catch { return { found: false, message: body.slice(0, 1000), detail: null }; }
  }
  const row = record(Array.isArray(parsed) ? parsed[0] : parsed);
  const get = (...keys: string[]) => {
    for (const k of keys) { const f = Object.keys(row).find(c => c.toUpperCase() === k); if (f) return String(row[f] ?? '').trim(); }
    return '';
  };
  const time = get('TIME');
  const detail: MeasuringDocumentDetail = {
    point: get('MEASURINGPOINT', 'POINT'), position: get('MEASPOSITION', 'PSORT'),
    description: get('DESCRIPITION', 'DESCRIPTION'), equipment: get('EQUIPMENT', 'EQUNR'),
    equipmentText: get('EDESCRIPITION', 'EDESCRIPTION'), date: toDisplayDate(get('DATE')),
    time: time === '00:00:00' || time === '000000' ? '' : time,
    characteristic: get('CHARACTERISTIC'), unit: get('CHARACTUNIT'),
    counter: get('COUNTEREAD', 'COUNTERREAD'), difference: get('DIFFERENCE'), readBy: get('READ', 'READBY'),
    desiri: get('DESIRI').toUpperCase(), targetValue: get('DESIR'), reading: get('READING', 'RECDV', 'MEAS_READING'), totalCounter: get('TOT_READ'),
  };
  const found = Object.entries(detail).some(([k, v]) => k !== 'desiri' && Boolean(v));
  const msg = get('MSGTXT', 'MESSAGE');
  return found ? { found, message: msg, detail } : { found: false, message: msg || 'Measurement Document not found in SAP.', detail: null };
};

export const displayMeasuringDocument = async (measDoc: string): Promise<MeasuringDocumentDisplayResult> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectMeasuringDocumentDisplayConfig(getActiveConfigs('GET'), getActiveSapSystem());
  if (!config) throw new Error('No active Measuring Document Display API (GET …/mes_document/doc) is configured in API Settings.');
  const result = await callSapViaProxy(config, buildMeasuringDocumentDisplayPayload(config, measDoc), { fetchCsrfOnRead: false });
  if (typeof result.body === 'string' && !result.body.trim()) return { found: false, message: `SAP returned no data for document ${measDoc.trim()}.`, detail: null };
  if (result.status < 200 || result.status >= 300) return { found: false, message: result.body || `SAP request failed (${result.status})`, detail: null };
  return parseMeasuringDocumentDisplay(result.body);
};
