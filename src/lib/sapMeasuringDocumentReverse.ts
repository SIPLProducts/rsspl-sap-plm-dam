import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

type Cfg = { endpointPath?: string; method?: string; status?: string; system?: string };
export const isMeasuringDocumentReverseConfig = (c: Cfg) =>
  String(c.method).toUpperCase() === 'PUT' && /\/mes_document\/doc/i.test(String(c.endpointPath ?? ''));

export const selectMeasuringDocumentReverseConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(c => c.status === 'Active' && isMeasuringDocumentReverseConfig(c) && (!system || !c.system || c.system === system));

const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};

export const buildMeasuringDocumentReversePayload = (config: SapApiConfig, measDoc: string) => {
  let base: Record<string, unknown> = {};
  try { base = { ...record(buildRequestBody(config)) }; } catch { base = {}; }
  const key = Object.keys(base).find(k => k.toUpperCase() === 'MEASDOC') ?? 'MEASDOC';
  base[key] = measDoc.trim();
  return base;
};

export type ReverseResult = { ok: boolean; type: string; message: string };
export const parseReverseResult = (body: unknown): ReverseResult => {
  let v: unknown = body;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { return { ok: false, type: '', message: v as string || 'SAP did not return a readable reply.' }; } }
  if (Array.isArray(v)) v = v[0];
  const r = record(v);
  const get = (...ks: string[]) => { for (const k of ks) { const f = Object.keys(r).find(x => x.toUpperCase() === k); if (f && String(r[f] ?? '').trim()) return String(r[f]).trim(); } return ''; };
  const type = get('TYPE').toUpperCase();
  return { ok: type === 'S', type, message: get('MESSAGE', 'MSGTXT') || (type === 'S' ? 'Reverse indicator set.' : 'SAP did not confirm the request.') };
};

export const reverseMeasuringDocument = async (measDoc: string): Promise<ReverseResult> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectMeasuringDocumentReverseConfig(getActiveConfigs('PUT'), getActiveSapSystem());
  if (!config) throw new Error('No active Measuring Document Reverse API (PUT …/mes_document/doc) is configured in API Settings.');
  const result = await callSapViaProxy(config, buildMeasuringDocumentReversePayload(config, measDoc));
  const parsed = parseReverseResult(result.body);
  if ((result.status < 200 || result.status >= 300) && !parsed.type) return { ok: false, type: '', message: String(result.body || `SAP request failed (${result.status})`) };
  return parsed;
};
