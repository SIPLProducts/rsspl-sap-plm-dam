import {
  buildSapHeaders,
  buildSapUrl,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  RENDER_PROXY_URL,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';
import { buildWorkOrderDisplayFields, normalizeWorkOrderRows, type SapWorkOrder } from '@/lib/sapWorkOrders';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };
export type WorkOrderLookupData = { row: SapWorkOrder; fields: SapFieldMapping[] };

export const WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD = { order: '000001000043' };

export const normalizeWorkOrderLookupPayload = (payload: unknown) => {
  const source = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
  const order = String(source.order ?? source.ORDER ?? source.AUFNR ?? '').trim();
  return { order };
};

const callProxyWithGetRawBody = async (
  config: SapApiConfig,
  payload: Record<string, unknown>,
): Promise<SapProxyResult> => {
  const requestConfig = { ...config, method: 'GET' } as SapApiConfig;
  const bodyText = JSON.stringify(payload);
  const sapHeaders = buildSapHeaders(requestConfig);
  delete (sapHeaders as Record<string, string>)['X-CSRF-Token'];
  delete (sapHeaders as Record<string, string>)['Content-Length'];
  const proxyUrl = config.connectionModeUrl
    ? `${config.connectionModeUrl.replace(/\/$/, '')}/proxy`
    : RENDER_PROXY_URL;

  const res = await fetch(proxyUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-proxy-secret': config.connectionModePassword || '',
    },
    body: JSON.stringify({
      url: buildSapUrl(config),
      method: 'GET',
      headers: sapHeaders,
      timeout: parseInt(config.timeout) || 30000,
      body: bodyText,
    }),
  });

  const json = await res.json();
  return {
    status: json.status || res.status,
    headers: json.headers || {},
    body: typeof json.body === 'string' ? json.body : JSON.stringify(json.body ?? ''),
  };
};

export const callWorkOrderLookup = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult> => {
  const normalized = normalizeWorkOrderLookupPayload(payload);
  return callProxyWithGetRawBody(config, normalized);
};

export const getWorkOrderLookupConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  return findActiveConfig('/dam/workorder/order', 'GET')
    || findActiveConfig('Work Order Ftech', 'GET')
    || findActiveConfig('Work Order Detail', 'GET');
};

export const fetchWorkOrderLookupData = async (order: string): Promise<WorkOrderLookupData> => {
  const normalizedOrder = order.trim();
  if (!normalizedOrder) throw new Error('Enter a Work Order number');

  const config = await getWorkOrderLookupConfig();
  if (!config) throw new Error('No active Work Order detail GET API configured in API Settings');
  const result = await callWorkOrderLookup(config, { order: normalizedOrder });
  if (result.status < 200 || result.status >= 300) {
    let message = result.body || `Get Work Order failed — ${result.status}`;
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        message = String((parsed as { error?: unknown }).error || message);
      }
    } catch {
      // Preserve the SAP response text.
    }
    throw new Error(message);
  }

  const rows = normalizeWorkOrderRows(result.body);
  const row = rows[0];
  if (!row) throw new Error(`SAP returned no data for Work Order ${normalizedOrder}`);
  return {
    row,
    fields: buildWorkOrderDisplayFields([row], Array.isArray(config.fields) ? config.fields : []),
  };
};