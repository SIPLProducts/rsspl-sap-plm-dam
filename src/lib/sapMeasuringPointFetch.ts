import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

type Cfg = { endpointPath?: string; method?: string; bodyTemplate?: string };
const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const findKey = (o: Record<string, unknown>, k: string) => Object.keys(o).find(c => c.toUpperCase() === k);

/** True when the saved body template wraps its fields in a `get_data` object. */
export const hasGetDataTemplate = (c: Cfg) => {
  try { const t = record(JSON.parse(String(c.bodyTemplate ?? ''))); const k = findKey(t, 'GET_DATA'); return Boolean(k && record(t[k]) === t[k]); } catch { return false; }
};

export const isMeasuringPointFetchConfig = (c: Cfg) =>
  String(c.method).toUpperCase() === 'GET' && /\/mes_document\/doc/i.test(String(c.endpointPath ?? '')) && hasGetDataTemplate(c);

export const MEASURING_POINT_FETCH_CONFIGS = [{
  id: 'mp-fetch', name: 'Measuring Point Fetch data', description: 'Fetch measuring point details',
  module: 'Measuring Document', baseUrl: '', endpointPath: '/dam/mes_document/doc?sap-client=300', method: 'GET',
  authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
  status: 'Active' as const, username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
  fields: [], bodyRootKey: '',
  bodyTemplate: JSON.stringify({ get_data: { MEASDOC: '' } }, null, 2),
}];

export const missingMeasuringPointFetchConfigs = (existing: Cfg[]) =>
  existing.some(isMeasuringPointFetchConfig) ? [] : MEASURING_POINT_FETCH_CONFIGS;

export const selectMeasuringPointFetchConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(c => c.status === 'Active' && isMeasuringPointFetchConfig(c) && (!system || !c.system || c.system === system));

export const buildMeasuringPointFetchPayload = (config: SapApiConfig, point: string) => {
  let base: Record<string, unknown> = {};
  try { base = { ...record(buildRequestBody(config)) }; } catch { base = {}; }
  const wrap = findKey(base, 'GET_DATA') ?? 'get_data';
  const inner = { ...record(base[wrap]) };
  inner[findKey(inner, 'MEASPNT') ?? findKey(inner, 'MEASDOC') ?? 'MEASDOC'] = point.trim();
  base[wrap] = inner;
  return base;
};

export type MeasuringPointDetail = { position: string; characteristic: string; unit: string; equipment: string; equipmentText: string; category: string; categoryText?: string; positionText?: string; characteristicText?: string; unitText?: string; totalReading?: string; targetValue?: string };
export type MeasuringPointFetchResult = { found: boolean; message: string; detail: MeasuringPointDetail | null };

export const parseMeasuringPointFetch = (body: unknown): MeasuringPointFetchResult => {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    if (!body.trim()) return { found: false, message: 'SAP returned an empty reply.', detail: null };
    try { parsed = JSON.parse(body); } catch { return { found: false, message: body.slice(0, 1000), detail: null }; }
  }
  const row = record(Array.isArray(parsed) ? parsed[0] : parsed);
  const get = (k: string) => { const f = findKey(row, k); return f ? String(row[f] ?? '').trim() : ''; };
  const detail: MeasuringPointDetail = {
    position: get('PSORT'), characteristic: get('ATINN'), unit: get('MSEHI'),
    equipment: get('EQUNR'), equipmentText: get('EQKTU'), category: get('MPTYP') || get('EQTYP'), categoryText: get('MPTYP_DES'), positionText: get('PSORT_DES'),
    characteristicText: get('ATINN_DES'), unitText: get('MESHI_DESC') || get('MSEHI_DESC'), totalReading: get('TOT_READ'), targetValue: get('DESIR') || get('DESIRI'),
  };
  const msg = get('MSGTXT') || get('MESSAGE');
  return Object.values(detail).some(Boolean)
    ? { found: true, message: msg, detail }
    : { found: false, message: msg || 'Measuring point not found in SAP.', detail: null };
};

export const fetchMeasuringPoint = async (point: string): Promise<MeasuringPointFetchResult> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectMeasuringPointFetchConfig(getActiveConfigs('GET'), getActiveSapSystem());
  if (!config) throw new Error('No active Measuring Point Fetch API (GET …/mes_document/doc with a get_data template) is configured in API Settings.');
  const result = await callSapViaProxy(config, buildMeasuringPointFetchPayload(config, point));
  if (result.status < 200 || result.status >= 300) return { found: false, message: result.body || `SAP request failed (${result.status})`, detail: null };
  return parseMeasuringPointFetch(result.body);
};
