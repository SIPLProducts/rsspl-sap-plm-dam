// DAM server-side SAP gateway (PR Hub pattern).
// Browser -> this Node layer (same origin) -> DAM middleware on 127.0.0.1:<port> -> SAP.
// The middleware URL, proxy secret and (when the database is reachable) SAP credentials
// are resolved here on the server, so the browser never connects to 127.0.0.1 and never
// has to send the proxy secret. SAP payloads, methods and CSRF handling are forwarded unchanged.

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

export const isLoopbackUrl = (value) => {
  try {
    const u = new URL(String(value || '').trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && LOOPBACK.has(u.hostname) && !u.username && !u.password;
  } catch { return false; }
};

const timeoutSignal = (ms) => { try { return AbortSignal.timeout(ms); } catch { return undefined; } };
const trimSlash = (s) => String(s || '').trim().replace(/\/+$/, '');
const flag = (v, dflt) => (v == null || v === '' ? dflt : !/^(0|false|no|off)$/i.test(String(v)));

export function createSapGateway(env = process.env, fetchImpl = fetch) {
  const supabaseUrl = trimSlash(env.SUPABASE_URL || env.VITE_SUPABASE_URL);
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || serviceKey;
  const requireSession = flag(env.SAP_GATEWAY_REQUIRE_SESSION, true);
  const allowRemote = flag(env.ALLOW_REMOTE_MIDDLEWARE, false);
  let cache = { at: 0, value: null };

  const rest = async (pathAndQuery) => {
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/${pathAndQuery}`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      signal: timeoutSignal(8000),
    });
    if (!res.ok) throw new Error(`settings read failed (${res.status})`);
    return res.json();
  };

  /** Saved settings, read server-side with the service key; env values override. */
  const loadSettings = async () => {
    if (cache.value && Date.now() - cache.at < 15000) return cache.value;
    let mw = {}, system = null;
    if (supabaseUrl && serviceKey) {
      const [mws, systems] = await Promise.all([
        rest('sap_middleware_settings?select=*&order=created_at.asc&limit=1'),
        rest('sap_systems?select=*&order=created_at.asc'),
      ]);
      mw = (mws || [])[0] || {};
      system = (systems || []).find((s) => s.is_active) || ((systems || []).length === 1 ? systems[0] : null);
    }
    const value = {
      middlewareUrl: trimSlash(env.MIDDLEWARE_URL || mw.middleware_url),
      proxySecret: env.PROXY_SECRET || mw.proxy_secret || '',
      sapUsername: env.SAP_USERNAME || system?.username || '',
      sapPassword: env.SAP_PASSWORD || system?.password || '',
    };
    cache = { at: Date.now(), value };
    return value;
  };

  const verifySession = async (authorization) => {
    if (!requireSession) return true;
    const token = /^Bearer\s+(.+)$/i.exec(String(authorization || ''))?.[1];
    if (!token || !supabaseUrl) return false;
    try {
      const res = await fetchImpl(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${token}` }, signal: timeoutSignal(8000),
      });
      return res.ok;
    } catch { return false; }
  };

  const checkTarget = (url) => {
    if (!url) return 'No Node.js Middleware URL is saved. Set it in API Settings → Middleware Configuration (e.g. http://127.0.0.1:3009).';
    if (!allowRemote && !isLoopbackUrl(url)) return `Middleware URL ${url} is not a loopback address. Use http://127.0.0.1:<port> (DEV 3009, QAS 3011, PRD 3013).`;
    return '';
  };

  /** POST /api/sap/proxy — body is the unchanged middleware envelope {url, method, headers, body, timeout}. */
  const proxy = async ({ authorization, bodyText }) => {
    if (!(await verifySession(authorization))) return { status: 401, json: { error: 'Sign in again: the SAP gateway needs a valid session.' } };
    let envelope;
    try { envelope = JSON.parse(bodyText || '{}'); } catch { return { status: 400, json: { error: 'Invalid JSON body.' } }; }
    if (!envelope || typeof envelope !== 'object' || typeof envelope.url !== 'string') return { status: 400, json: { error: 'Missing SAP url.' } };
    const settings = await loadSettings();
    const problem = checkTarget(settings.middlewareUrl);
    if (problem) return { status: 502, json: { error: problem } };
    const headers = { ...(envelope.headers || {}) };
    const authKey = Object.keys(headers).find((k) => k.toLowerCase() === 'authorization');
    // Server-held SAP credentials replace whatever the browser built, only where Basic Auth was requested.
    if (authKey && settings.sapUsername && settings.sapPassword) {
      headers[authKey] = `Basic ${Buffer.from(`${settings.sapUsername}:${settings.sapPassword}`).toString('base64')}`;
    }
    const timeout = Number(envelope.timeout) || 30000;
    try {
      const res = await fetchImpl(`${settings.middlewareUrl}/proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-proxy-secret': settings.proxySecret },
        body: JSON.stringify({ ...envelope, headers }),
        signal: timeoutSignal(timeout * 2 + 5000),
      });
      return { status: res.status, text: await res.text(), contentType: res.headers.get('content-type') || 'application/json' };
    } catch (e) {
      return { status: 502, json: { error: `DAM middleware at ${settings.middlewareUrl} could not be reached: ${e?.message || e}` } };
    }
  };

  /** GET /api/sap/health[?url=http://127.0.0.1:port] — checks the middleware only; SAP is not contacted. */
  const health = async ({ authorization, url }) => {
    if (!(await verifySession(authorization))) return { status: 401, json: { ok: false, error: 'Sign in again: the SAP gateway needs a valid session.' } };
    const settings = await loadSettings().catch(() => ({ middlewareUrl: '' }));
    const target = url && isLoopbackUrl(url) ? trimSlash(url) : settings.middlewareUrl;
    const problem = checkTarget(target);
    if (problem) return { status: 200, json: { ok: false, gateway: true, middlewareUrl: target, error: problem } };
    const started = Date.now();
    try {
      const res = await fetchImpl(`${target}/health`, { signal: timeoutSignal(8000) });
      const body = await res.json().catch(() => ({}));
      return { status: 200, json: { ...body, ok: res.ok && body?.ok === true, gateway: true, middlewareUrl: target, latencyMs: Date.now() - started } };
    } catch (e) {
      return { status: 200, json: { ok: false, gateway: true, middlewareUrl: target, latencyMs: Date.now() - started, error: `Cannot reach ${target}: ${e?.message || e}` } };
    }
  };

  return { proxy, health, loadSettings, clearCache: () => { cache = { at: 0, value: null }; } };
}

const readBody = (req, limit = 25 * 1024 * 1024) => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('Body too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  req.on('error', reject);
});

/** Connect-style middleware usable by Node http, Express or the Vite dev server. */
export function sapGatewayMiddleware(gateway) {
  return async (req, res, next) => {
    const u = new URL(req.url || '/', 'http://local');
    const send = (r) => {
      res.statusCode = r.status;
      res.setHeader('Content-Type', r.contentType || 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(r.text ?? JSON.stringify(r.json));
    };
    try {
      if (u.pathname === '/api/sap/proxy' && req.method === 'POST') {
        return send(await gateway.proxy({ authorization: req.headers.authorization, bodyText: await readBody(req) }));
      }
      if (u.pathname === '/api/sap/health' && req.method === 'GET' && u.searchParams.get('probe') === '1') {
        return send({ status: 200, json: { ok: true, gateway: true } });
      }
      if (u.pathname === '/api/sap/health' && req.method === 'GET') {
        return send(await gateway.health({ authorization: req.headers.authorization, url: u.searchParams.get('url') || '' }));
      }
    } catch (e) {
      return send({ status: 500, json: { error: e?.message || 'Gateway error' } });
    }
    return next ? next() : send({ status: 404, json: { error: 'Not found' } });
  };
}
