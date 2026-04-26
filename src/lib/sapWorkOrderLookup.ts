import { buildSapHeaders, buildSapUrl, RENDER_PROXY_URL, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD = { order: '000001000043' };

export const normalizeWorkOrderLookupPayload = (payload: unknown) => {
  const source = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
  const order = String(source.order ?? source.ORDER ?? source.AUFNR ?? WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD.order)
    .trim()
    .padStart(12, '0');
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