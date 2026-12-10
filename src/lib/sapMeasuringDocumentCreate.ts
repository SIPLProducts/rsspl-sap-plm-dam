import { gatePassUserId } from '@/lib/sapGatePass';
import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

const MD_PATH = '/dam/mes_document/doc?sap-client=300';

/** Default API Settings card; added only when no matching card exists. */
export const MEASURING_DOCUMENT_CONFIGS = [{
  id: 'md-create', name: 'Create Measurement Document', description: 'Create a Measurement Document',
  module: 'Measuring Document', baseUrl: '', endpointPath: MD_PATH, method: 'POST',
  authType: 'Basic Auth', sapClient: '', timeout: '30000', connectionMode: '',
  status: 'Active' as const, username: '', password: '', connectionModeUrl: '', connectionModePassword: '',
  fields: [], bodyRootKey: '',
  bodyTemplate: JSON.stringify({ POINT: '', PSORT: '', SHORT_TEXT: '', RECDC: '', READING_AFTER_ACTION: '', ZUSER: '' }, null, 2),
}];

const isMdAddress = (c: { endpointPath?: string; method?: string }) =>
  String(c.method).toUpperCase() === 'POST' && /\/mes_document\/doc/i.test(String(c.endpointPath ?? ''));

export const missingMeasuringDocumentConfigs = (existing: Array<{ endpointPath?: string; method?: string }>) =>
  existing.some(isMdAddress) ? [] : MEASURING_DOCUMENT_CONFIGS;

/** Identified by its POST address, not by its name. */
export const selectMeasuringDocumentCreateConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(c => c.status === 'Active' && isMdAddress(c) && (!system || !c.system || c.system === system));

export type MeasuringDocumentValues = { point: string; position: string; shortText: string; reading: string; afterTask: boolean };

const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};

export const buildMeasuringDocumentPayload = (config: SapApiConfig, v: MeasuringDocumentValues) => {
  let base: Record<string, unknown> = {};
  try { base = { ...record(buildRequestBody(config)) }; } catch { base = {}; }
  const set = (key: string, value: string) => {
    const existing = Object.keys(base).find(k => k.toUpperCase() === key);
    base[existing ?? key] = value;
  };
  set('POINT', v.point.trim());
  set('PSORT', v.position.trim());
  set('SHORT_TEXT', v.shortText);
  set('RECDC', v.reading.trim());
  set('READING_AFTER_ACTION', v.afterTask ? 'X' : '');
  set('ZUSER', gatePassUserId(config));
  return base;
};

export type MeasuringDocumentResult = { success: boolean; message: string; documentNumber: string };

export const parseMeasuringDocumentResponse = (body: unknown): MeasuringDocumentResult => {
  let parsed: unknown = body;
  if (typeof body === 'string') {
    if (!body.trim()) return { success: false, message: 'SAP returned an empty reply. Creation is not confirmed — check SAP before saving again.', documentNumber: '' };
    try { parsed = JSON.parse(body); } catch { return { success: false, message: body.slice(0, 1000), documentNumber: '' }; }
  }
  const row = record(Array.isArray(parsed) ? parsed[0] : parsed);
  const get = (k: string) => { const key = Object.keys(row).find(c => c.toUpperCase() === k); return key ? String(row[key] ?? '').trim() : ''; };
  const message = get('MSGTXT') || get('MESSAGE');
  const number = /measurement\s+document\s+(\d+)/i.exec(message)?.[1] ?? '';
  const success = get('STATUS').toUpperCase() === 'TRUE' && Boolean(number);
  return { success, message: message || 'SAP did not confirm the Measurement Document creation.', documentNumber: success ? number : '' };
};

export const createMeasuringDocument = async (v: MeasuringDocumentValues): Promise<MeasuringDocumentResult> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectMeasuringDocumentCreateConfig(getActiveConfigs('POST'), getActiveSapSystem());
  if (!config) throw new Error('No active Create Measurement Document API is configured in API Settings. Nothing was sent.');
  const result = await callSapViaProxy(config, buildMeasuringDocumentPayload(config, v));
  if (result.status < 200 || result.status >= 300) {
    return { success: false, message: result.body || `SAP request failed (${result.status})`, documentNumber: '' };
  }
  return parseMeasuringDocumentResponse(result.body);
};

/** SAP RECDC is "Counter read": Counter reading wins, MeasRdg is the fallback. */
export const pickMeasuringReading = (counter: string, measRdg: string) => counter.trim() || measRdg.trim();
