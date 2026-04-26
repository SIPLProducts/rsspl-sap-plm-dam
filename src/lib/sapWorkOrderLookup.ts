import { buildSapHeaders, buildSapUrl, callSapViaProxy, RENDER_PROXY_URL, type SapApiConfig } from '@/lib/sapConfig';

export type SapProxyResult = { status: number; headers: Record<string, string>; body: string };

export const WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD = { order: '000001000043' };

export const normalizeWorkOrderLookupPayload = (payload: unknown) => {
  const source = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {};
  const order = String(source.order ?? source.ORDER ?? source.AUFNR ?? WORK_ORDER_LOOKUP_SAMPLE_PAYLOAD.order)
    .trim()
    .padStart(12, '0');
  return { order };
};

const hasUsableSapBody = (result: SapProxyResult) => {
  const body = String(result.body ?? '').trim();
  return body.length > 0 && !/data is not available/i.test(body);
};

const callProxyWithBody = async (
  config: SapApiConfig,
  payload: Record<string, unknown>,
  method: 'GET' | 'POST',
  rawJsonBody = false,
): Promise<SapProxyResult> => {
  const requestConfig = { ...config, method } as SapApiConfig;
  const bodyText = JSON.stringify(payload);
  const sapHeaders = {
    ...buildSapHeaders(requestConfig),
    'Content-Length': String(new TextEncoder().encode(bodyText).length),
  };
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
      method,
      headers: sapHeaders,
      timeout: parseInt(config.timeout) || 30000,
      body: rawJsonBody ? bodyText : payload,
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
  const getConfig = { ...config, method: 'GET' } as SapApiConfig;
  const postConfig = { ...config, method: 'POST' } as SapApiConfig;

  const getWithBodyResult = await callProxyWithBody(getConfig, normalized, 'GET');
  if (hasUsableSapBody(getWithBodyResult)) return getWithBodyResult;

  const getWithRawJsonResult = await callProxyWithBody(getConfig, normalized, 'GET', true);
  if (hasUsableSapBody(getWithRawJsonResult)) return getWithRawJsonResult;

  const postJsonResult = await callSapViaProxy(postConfig, normalized);
  if (hasUsableSapBody(postJsonResult)) return postJsonResult;

  const postRawJsonResult = await callProxyWithBody(postConfig, normalized, 'POST', true);
  if (hasUsableSapBody(postRawJsonResult)) return postRawJsonResult;

  const upperCaseResult = await callSapViaProxy(postConfig, { ORDER: normalized.order });
  if (hasUsableSapBody(upperCaseResult)) return upperCaseResult;

  return getWithBodyResult.body.trim() ? getWithBodyResult : postJsonResult;
};