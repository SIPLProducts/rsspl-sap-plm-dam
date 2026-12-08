import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

type Cfg = { endpointPath?: string; method?: string; bodyTemplate?: string };
const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const findKey = (o: Record<string, unknown>, k: string) => Object.keys(o).find(c => c.toUpperCase() === k.toUpperCase());

export const hasListTemplate = (c: Cfg) => {
  try { const t = record(JSON.parse(String(c.bodyTemplate ?? ''))); const k = findKey(t, 'LIST'); return Boolean(k && record(t[k]) === t[k]); } catch { return false; }
};

/** Measuring Document List: GET to mes_document/doc whose template wraps filters in a `list` object. */
export const isMeasuringDocumentListConfig = (c: Cfg) =>
  String(c.method).toUpperCase() === 'GET' && /\/mes_document\/doc/i.test(String(c.endpointPath ?? '')) && hasListTemplate(c);

export const selectMeasuringDocumentListConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(c => c.status === 'Active' && isMeasuringDocumentListConfig(c) && (!system || !c.system || c.system === system));

export const MD_LIST_FILTER_KEYS = ['mpt_from', 'mpt_to', 'equnr_from', 'equnr_to', 'date_from', 'date_to', 'time_from', 'time_to', 'mdocm_from', 'mdocm_to', 'catlog', 'codgr', 'vlcod'] as const;
export type MdListFilters = Record<(typeof MD_LIST_FILTER_KEYS)[number], string>;
export const emptyMdListFilters = (): MdListFilters => Object.fromEntries(MD_LIST_FILTER_KEYS.map(k => [k, ''])) as MdListFilters;

/** Every screen filter (blank included) replaces the template sample so saved samples never reach SAP. */
export const buildMeasuringDocumentListPayload = (config: SapApiConfig, filters: MdListFilters) => {
  let base: Record<string, unknown> = {};
  try { base = { ...record(buildRequestBody(config)) }; } catch { base = {}; }
  const wrap = findKey(base, 'LIST') ?? 'list';
  const inner = { ...record(base[wrap]) };
  for (const k of MD_LIST_FILTER_KEYS) inner[findKey(inner, k) ?? k] = String(filters[k] ?? '').trim();
  base[wrap] = inner;
  return base;
};

export type MeasuringDocumentRow = {
  measDoc: string; point: string; position: string; pointText: string; equipment: string; date: string; time: string;
  cancelled: string; reading: string; counter: string; difference: string; unit: string; annualEstimate: string;
  createdBy: string; createdOn: string; createdAt: string;
};

export const parseMeasuringDocumentList = (body: unknown): MeasuringDocumentRow[] => {
  let parsed: unknown = body;
  if (typeof body === 'string') { if (!body.trim()) return []; try { parsed = JSON.parse(body); } catch { return []; } }
  let rows: unknown = parsed;
  for (let i = 0; i < 3 && !Array.isArray(rows); i++) {
    const r = record(rows); const k = Object.keys(r).find(x => Array.isArray(r[x]) || /^(d|data|results|list|value)$/i.test(x));
    if (!k) break; rows = r[k];
  }
  if (!Array.isArray(rows)) rows = Object.keys(record(parsed)).length ? [parsed] : [];
  return (rows as unknown[]).map(x => {
    const row = record(x);
    const get = (k: string) => { const f = findKey(row, k); return f ? String(row[f] ?? '').trim() : ''; };
    return {
      measDoc: get('MEAS_DOC'), point: get('POINT'), position: get('PSORT'), pointText: get('PTTXT'), equipment: get('EQUNR'),
      date: get('DATE'), time: get('TIME'), cancelled: get('CANCL'), reading: get('RDTOT'), counter: get('CNTRC'),
      difference: get('CDIFC'), unit: get('UNITC'), annualEstimate: get('PYEAC'), createdBy: get('ERNAM'), createdOn: get('ERDAT'), createdAt: get('ERUHR'),
    };
  }).filter(r => r.measDoc || r.point || r.equipment);
};

export const fetchMeasuringDocumentList = async (filters: MdListFilters): Promise<MeasuringDocumentRow[]> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectMeasuringDocumentListConfig(getActiveConfigs('GET'), getActiveSapSystem());
  if (!config) throw new Error('No active Measuring Document List API (GET …/mes_document/doc with a list template) is configured in API Settings.');
  const result = await callSapViaProxy({ ...config, method: 'GET' }, buildMeasuringDocumentListPayload(config, filters), { fetchCsrfOnRead: false });
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `SAP request failed (${result.status})`);
  return parseMeasuringDocumentList(result.body);
};
