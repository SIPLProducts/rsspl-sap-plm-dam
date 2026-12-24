import {
  buildSapHeaders,
  buildSapUrl,
  fetchMiddlewareSettings,
  fetchSapConfigs,
  fetchSapSystems,
  findActiveConfig,
  getActiveSapSystem,
  loadSapConfigs,
  resolveConfig,
  resolveProxyEndpoint,
  detectSapGateway,
  sapGatewayHeaders,
  type SapApiConfig,
  type SapFieldMapping,
} from '@/lib/sapConfig';
import { normalizeWorkOrderRows, type SapWorkOrder } from '@/lib/sapWorkOrders';
import { trackSapRequest } from '@/lib/sapActivity';
import { getSapSession } from '@/lib/sapLogin';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };
export type WorkOrderLookupData = { row: SapWorkOrder; fields: SapFieldMapping[] };

export const WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD = { order: '000001000043' };

/**
 * Identify the read-only Work Order detail API (GET with `{ order }` body).
 * Matched by address with any prefix (e.g. /dam/workorder/order), so a name
 * spelling such as "Work Order Ftech" does not decide it. Write APIs excluded.
 */
export const isWorkOrderLookupApi = (cfg: { name?: string; endpointPath?: string; method?: string }) => {
  const name = String(cfg.name || '').toLowerCase().trim();
  // Release / completion / change APIs share this address with POST/PUT.
  if (cfg.method && cfg.method.toUpperCase() !== 'GET') return false;
  const path = String(cfg.endpointPath || '').split('?')[0].replace(/\/+$/, '');
  if (/(create|change|update|add|edit|modify)/i.test(name)) return false;
  return /\/workorder\/order$/i.test(path)
    || /(get|fetch|lookup|display|detail)\s+work\s*orders?|work\s*order\s*(lookup|detail|display|get|fetch)/i.test(name);
};

/** True when a body asks the detail lookup for an order (or is empty/not an object). */
export const isWorkOrderLookupBody = (payload: unknown) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return true;
  const keys = Object.keys(payload as Record<string, unknown>);
  if (keys.length === 0) return true;
  return keys.some(k => ['order', 'aufnr'].includes(k.toLowerCase()));
};

/** Order Type → Maintenance Activity API shares the address; its body template has WORD_TYPE. */
export const isOrderTypeActivityTemplate = (template?: string) => /"WORD_TYPE"\s*:/i.test(String(template || ''));

export const normalizeWorkOrderLookupPayload = (payload: unknown) => {
  const source = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
  const order = String(source.order ?? source.ORDER ?? source.AUFNR ?? '').trim();
  const user = getSapSession()?.user;
  return { order, ZUSER_ID: typeof user === 'string' ? user.trim() : '' };
};

export const callProxyWithGetRawBody = async (
  config: SapApiConfig,
  payload: Record<string, unknown>,
): Promise<SapProxyResult> => {
  const requestConfig = { ...config, method: 'GET' } as SapApiConfig;
  const bodyText = JSON.stringify(payload);
  const sapHeaders = buildSapHeaders(requestConfig);
  delete (sapHeaders as Record<string, string>)['X-CSRF-Token'];
  delete (sapHeaders as Record<string, string>)['Content-Length'];
  await detectSapGateway();
  const proxyUrl = resolveProxyEndpoint(config.connectionModeUrl);

  const res = await fetch(proxyUrl, {
    method: 'POST',
    headers: await sapGatewayHeaders(config.connectionModePassword),
    body: JSON.stringify({
      url: buildSapUrl(config),
      method: 'GET',
      headers: sapHeaders,
      timeout: parseInt(config.timeout) || 30000,
      body: bodyText,
    }),
  });

  const responseText = await res.text();
  if (/^\s*<(!doctype|html)/i.test(responseText)) {
    throw new Error('Could not reach the SAP middleware (got a web page instead of SAP data). Check Middleware Configuration in API Settings.');
  }
  let json: unknown;
  try {
    json = responseText ? JSON.parse(responseText) : undefined;
  } catch {
    throw new Error(responseText || `SAP proxy returned an invalid response (${res.status})`);
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error(`SAP proxy returned an invalid response (${res.status})`);
  }
  const envelope = json as Record<string, unknown>;
  if (!res.ok) {
    const proxyError = String(envelope.error ?? envelope.body ?? responseText ?? '').trim();
    throw new Error(proxyError || `SAP proxy request failed (${res.status})`);
  }
  const proxyStatus = Number(envelope.status);
  return {
    status: Number.isFinite(proxyStatus) ? proxyStatus : res.status,
    headers: envelope.headers && typeof envelope.headers === 'object' && !Array.isArray(envelope.headers)
      ? envelope.headers as Record<string, string>
      : {},
    body: typeof envelope.body === 'string' ? envelope.body : JSON.stringify(envelope.body ?? ''),
  };
};

export const callWorkOrderLookup = async (
  config: SapApiConfig,
  payload: unknown,
): Promise<SapProxyResult> => {
  const normalized = normalizeWorkOrderLookupPayload(payload);
  if (!normalized.ZUSER_ID) throw new Error('Sign in with your SAP account before fetching a Work Order.');
  return trackSapRequest(() => callProxyWithGetRawBody(config, normalized));
};

export const getWorkOrderLookupConfig = async (): Promise<SapApiConfig | undefined> => {
  await Promise.all([fetchSapConfigs(), fetchSapSystems(), fetchMiddlewareSettings()]);
  const system = getActiveSapSystem();
  const detail = loadSapConfigs().filter(c => c.status === 'Active' && c.method === 'GET'
    && /\/workorder\/order(\?|$)/i.test(c.endpointPath || '') && !isOrderTypeActivityTemplate(c.bodyTemplate));
  const preferred = detail.find(c => system && (c.system || '') === system) || detail[0];
  if (preferred) return resolveConfig(preferred);
  return findActiveConfig('Work Order Ftech', 'GET')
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
  if (!row) {
    let sapText = '';
    try {
      const parsed = JSON.parse(result.body);
      if (typeof parsed === 'string') sapText = parsed;
      else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const p = parsed as Record<string, unknown>;
        sapText = String(p.MSGTXT ?? p.MESSAGE ?? p.message ?? p.error ?? '');
      }
    } catch {
      sapText = String(result.body || '').slice(0, 200);
    }
    throw new Error(sapText.trim()
      ? `SAP replied for Work Order ${normalizedOrder}: ${sapText.trim()}`
      : `SAP returned no data for Work Order ${normalizedOrder}`);
  }
  const response = row.SapResponse || {};
  const configuredByPath = new Map((config.fields || []).map(field => [String(field.sapParameter || '').toLowerCase(), field]));
  const fields: SapFieldMapping[] = [];
  const append = (path: string) => {
    const configured = configuredByPath.get(path.toLowerCase());
    fields.push({
      ...configured,
      sapParameter: path,
      uiFieldName: configured?.uiFieldName || path.split('.').pop()?.replace(/_/g, ' ') || path,
    });
  };
  Object.entries(response).forEach(([key, value]) => {
    if (key.toUpperCase() === 'OPERATIONS' && Array.isArray(value)) {
      const nested = value.find(item => item && typeof item === 'object' && !Array.isArray(item));
      Object.keys((nested || {}) as Record<string, unknown>).forEach(child => append(`OPERATIONS[].${child}`));
      return;
    }
    if (key.toUpperCase() === 'COMPONENTS' && Array.isArray(value)) {
      const nested = value.find(item => item && typeof item === 'object' && !Array.isArray(item));
      Object.keys((nested || {}) as Record<string, unknown>).forEach(child => append(`COMPONENTS[].${child}`));
      return;
    }
    append(key);
  });
  return {
    row,
    fields,
  };
};