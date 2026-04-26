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
  delete (sapHeaders as Record<string, string>)['X-CSRF-Token'];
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
      timeout: method === 'GET' ? Math.min(parseInt(config.timeout) || 30000, 10000) : (parseInt(config.timeout) || 30000),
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


const callProxyWithQueryParam = async (
  config: SapApiConfig,
  payload: Record<string, unknown>,
): Promise<SapProxyResult> => {
  const requestConfig = { ...config, method: 'GET' } as SapApiConfig;
  const sapHeaders = buildSapHeaders(requestConfig);
  delete (sapHeaders as Record<string, string>)['X-CSRF-Token'];
  const url = new URL(buildSapUrl(config));
  url.searchParams.set('order', String(payload.order || ''));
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
      url: url.toString(),
      method: 'GET',
      headers: sapHeaders,
      timeout: Math.min(parseInt(config.timeout) || 30000, 10000),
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

  const postJsonResult = await callSapViaProxy(postConfig, normalized);
  if (hasUsableSapBody(postJsonResult)) return postJsonResult;

  const postRawJsonResult = await callProxyWithBody(postConfig, normalized, 'POST', true);
  if (hasUsableSapBody(postRawJsonResult)) return postRawJsonResult;

  const upperCaseResult = await callSapViaProxy(postConfig, { ORDER: normalized.order });
  if (hasUsableSapBody(upperCaseResult)) return upperCaseResult;

  const getWithQueryResult = await callProxyWithQueryParam(getConfig, normalized);
  if (hasUsableSapBody(getWithQueryResult)) return getWithQueryResult;

  const getWithBodyResult = await callProxyWithBody(getConfig, normalized, 'GET');
  if (hasUsableSapBody(getWithBodyResult)) return getWithBodyResult;

  return postJsonResult.body.trim() || postJsonResult.status !== 200 ? postJsonResult : getWithQueryResult;
};