import { buildRequestBody, callSapViaProxy, fetchMiddlewareSettings, fetchSapConfigs, fetchSapSystems, getActiveConfigs, getActiveSapSystem, type SapApiConfig } from '@/lib/sapConfig';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const keyFor = (value: Record<string, unknown>, key: string) =>
  Object.keys(value).find(candidate => candidate.toUpperCase() === key.toUpperCase());
const parseTemplate = (config: Pick<SapApiConfig, 'bodyTemplate'>) => {
  try { return record(JSON.parse(config.bodyTemplate || '')); } catch { return {}; }
};

/** Identified by ACTION=SERVICE_FETCH in its configured body, not by its name. */
export const selectServiceFetchConfig = (configs: SapApiConfig[], system: string) =>
  configs.find(config => {
    const template = parseTemplate(config);
    const actionKey = keyFor(template, 'ACTION');
    return config.status === 'Active'
      && config.method.toUpperCase() === 'POST'
      && Boolean(actionKey) && String(template[actionKey!]).toUpperCase() === 'SERVICE_FETCH'
      && (!system || !config.system || config.system === system);
  });

export type ServiceFetchRow = { SERVICE_NUMBER: string; ACTIVITY?: string; QUANTITY?: string };

export const buildServiceFetchPayload = (config: SapApiConfig, row: ServiceFetchRow) => {
  const body = { ...record(buildRequestBody(config)) };
  const set = (key: string, value: string | undefined) => { body[keyFor(body, key) ?? key] = value ?? ''; };
  set('ACTIVITY', row.ACTIVITY);
  set('SERVICE_NUMBER', row.SERVICE_NUMBER.trim());
  set('QUANTITY', row.QUANTITY);
  return body;
};

/** Keys are Services table columns (SERVICE_COLUMNS). */
export type ServiceFetchResult = { success: boolean; message: string; values: Record<string, string> };

const MAP: [string, string][] = [
  ['KTEXT1', 'SERVICE_SHORT_TEXT'], ['MENGE', 'QUANTITY'], ['MEINS', 'UNIT'], ['BRTWR', 'GROSS_PRICE'],
  ['WAERS', 'CURRENCY'], ['NETWR', 'NET_VALUE'], ['TAXTARIFFCODE', 'TAX_TARIFF_CODE'], ['SAKTO', 'COST_ELEMENT'], ['SAKTO', 'GL_ACCOUNT'],
];

export const parseServiceFetchResponse = (body: unknown): ServiceFetchResult => {
  let parsed: unknown = body;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch { /* keep text */ } }
  const outer = record(parsed);
  if ('body' in outer && !keyFor(outer, 'SERVICE_NUMBER')) {
    const inner = outer.body;
    try { parsed = typeof inner === 'string' ? JSON.parse(inner) : inner; } catch { parsed = inner; }
  }
  if (Array.isArray(parsed)) parsed = parsed[0];
  const row = record(parsed);
  const get = (k: string) => { const key = keyFor(row, k); return key ? String(row[key] ?? '').trim() : ''; };
  const messages = row[keyFor(row, 'MESSAGES') ?? ''];
  const first = Array.isArray(messages) ? record(messages[0]) : {};
  const msgType = String(first[keyFor(first, 'TYPE') ?? ''] ?? get('TYPE')).toUpperCase();
  const message = get('MESSAGE') || get('MSGTXT') || String(first[keyFor(first, 'MESSAGE') ?? ''] ?? '') || (typeof parsed === 'string' ? parsed : '');
  const status = get('STATUS').toUpperCase();
  const failed = status === 'FALSE' || msgType === 'E' || msgType === 'A';
  const values: Record<string, string> = {};
  for (const [target, source] of MAP) { const v = get(source); if (v) values[target] = v; }
  if (failed || !Object.keys(values).length) return { success: false, message: message || 'SAP did not return service details', values: {} };
  return { success: true, message, values };
};

export const fetchServiceDetails = async (row: ServiceFetchRow): Promise<ServiceFetchResult> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const config = selectServiceFetchConfig(getActiveConfigs('POST'), getActiveSapSystem());
  if (!config) throw new Error('No active Work Order Service Fetch API is configured');
  const result = await callSapViaProxy(config, buildServiceFetchPayload(config, row));
  if (result.status < 200 || result.status >= 300) throw new Error(result.body || `Service fetch failed (${result.status})`);
  return parseServiceFetchResponse(result.body);
};
