/** Readable explanation for a failed API Settings test request. Never includes secrets. */
export const describeTestNetworkError = (err: unknown, proxyUrl: string): string => {
  let origin = proxyUrl;
  try { origin = new URL(proxyUrl).origin; } catch { /* keep raw */ }
  if (err instanceof DOMException && err.name === 'AbortError') {
    return `The connection server at ${origin} did not answer before the timeout.`;
  }
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(raw)) {
    return `Could not reach the connection server at ${origin}. The tunnel may be offline, its address may have changed, or the browser blocked it. Check Middleware Configuration and that the middleware is running.`;
  }
  return raw || 'Network error';
};

/** Parse a proxy response body that may not be JSON (e.g. an ngrok offline page). */
export const parseProxyText = (text: string, httpStatus: number): Record<string, unknown> => {
  try {
    const json = JSON.parse(text);
    if (json && typeof json === 'object') return json as Record<string, unknown>;
  } catch { /* fall through */ }
  return { status: httpStatus, body: text || `Connection server returned HTTP ${httpStatus} with no JSON body.` };
};

/** Hint for a middleware rejection of the proxy password. `cardOverrides` = this API card has its own Connection Mode Password. */
export const proxySecretHint = (status: number, body: string, cardOverrides: boolean): string => {
  if (status !== 401 || !/x-proxy-secret/i.test(body)) return '';
  return cardOverrides
    ? 'Middleware rejected the proxy password. This card has its own Connection Mode Password, which overrides the Middleware secret; clear it in Credentials or make it match PROXY_SECRET.'
    : 'Middleware rejected the proxy password from Middleware settings. Make the Proxy Secret match PROXY_SECRET in the middleware .env.';
};
