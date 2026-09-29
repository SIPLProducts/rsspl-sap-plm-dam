/**
 * Local SAP Middleware
 * --------------------
 * Runs on a machine inside your network that can reach SAP, and is exposed to
 * the web app through ngrok (or any HTTPS tunnel / reverse proxy).
 *
 * Contract (matches src/lib/sapConfig.ts -> callSapViaProxy):
 *   POST /proxy
 *     headers: { 'x-proxy-secret': <PROXY_SECRET>, 'content-type': 'application/json' }
 *     body:    { url, method, headers, timeout, body }
 *     returns: { status, headers, body }   (body is always a string)
 *
 *   GET /health -> { ok: true, ... }
 *
 * No SAP host, IP or credential is stored here — everything comes from the
 * per-endpoint configuration in the app's API Settings screen. That is what
 * allows one running middleware to serve many SAP systems (DEV/QAS/PRD).
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const https = require('https');

/** Preserve an explicitly supplied payload for any HTTP method, including GET. */
function requestData(body) {
  return body === undefined ? undefined : body;
}

const REDACTED = '***redacted***';
const SENSITIVE_KEY = /authorization|cookie|secret|password|token/i;

/** Recursively redact credentials without changing the payload that is forwarded. */
function sanitizeForLog(value, seen = new WeakSet()) {
  if (value === null || value === undefined || typeof value !== 'object') return value;
  if (Buffer.isBuffer(value)) return value.toString('utf8');
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForLog(item, seen));
  }

  const sanitized = {};
  for (const [key, item] of Object.entries(value)) {
    sanitized[key] = SENSITIVE_KEY.test(key) ? REDACTED : sanitizeForLog(item, seen);
  }
  return sanitized;
}

/** Produce an untruncated, readable capture while preserving strings exactly. */
function formatCapturedBody(body) {
  if (body === undefined) return '[no body]';
  if (typeof body === 'string') {
    try {
      return JSON.stringify(sanitizeForLog(JSON.parse(body)), null, 2);
    } catch {
      return body;
    }
  }
  if (Buffer.isBuffer(body)) return body.toString('utf8');
  try {
    return JSON.stringify(sanitizeForLog(body), null, 2);
  } catch {
    return String(body);
  }
}

const PORT = parseInt(process.env.PORT || '3009', 10);
const PROXY_SECRET = process.env.PROXY_SECRET || '';
const SAP_INSECURE_TLS = String(process.env.SAP_INSECURE_TLS).toLowerCase() === 'true';
const VERBOSE = String(process.env.VERBOSE).toLowerCase() === 'true';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const ALLOWED_TARGET_HOSTS = (process.env.ALLOWED_TARGET_HOSTS || '')
  .split(',')
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

const app = express();

app.use(express.json({ limit: '15mb' }));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      const error = new Error(`Origin not allowed: ${origin}`);
      error.code = 'CORS_ORIGIN_DENIED';
      return callback(error);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['content-type', 'x-proxy-secret', 'authorization'],
  })
);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function redactHeaders(headers = {}) {
  return sanitizeForLog(headers);
}

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

/** Only allow http(s) targets — blocks file:// and similar. */
function isValidTarget(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Restrict forwarding to configured SAP hosts when an allowlist is present. */
function isAllowedTarget(url) {
  if (ALLOWED_TARGET_HOSTS.length === 0) return true;
  try {
    const parsed = new URL(url);
    return ALLOWED_TARGET_HOSTS.includes(parsed.host.toLowerCase());
  } catch {
    return false;
  }
}

const httpsAgent = SAP_INSECURE_TLS ? new https.Agent({ rejectUnauthorized: false }) : undefined;

function pickHeader(headers, name) {
  const key = Object.keys(headers || {}).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? headers[key] : undefined;
}

function stringifyBody(data) {
  if (data === undefined || data === null) return '';
  if (typeof data === 'string') return data;
  if (Buffer.isBuffer(data)) return data.toString('utf8');
  try {
    return JSON.stringify(data);
  } catch {
    return String(data);
  }
}

/**
 * Fetch an X-CSRF-Token + session cookies from SAP.
 * SAP requires the write call to reuse the same session that issued the token.
 */
async function fetchCsrf(url, headers, timeout) {
  const csrfHeaders = { ...headers, 'X-CSRF-Token': 'Fetch' };
  delete csrfHeaders['Content-Type'];
  delete csrfHeaders['content-type'];

  const res = await axios.request({
    url,
    method: 'GET',
    headers: csrfHeaders,
    timeout,
    httpsAgent,
    validateStatus: () => true,
    maxRedirects: 0,
  });

  const token = pickHeader(res.headers, 'x-csrf-token');
  const setCookie = res.headers['set-cookie'] || [];
  const cookie = Array.isArray(setCookie)
    ? setCookie.map((c) => String(c).split(';')[0]).join('; ')
    : String(setCookie).split(';')[0];

  log(`CSRF fetch -> status ${res.status}, token=${token ? 'yes' : 'no'}, cookies=${cookie ? 'yes' : 'no'}`);
  return { token, cookie };
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sap-local-middleware',
    time: new Date().toISOString(),
    secretConfigured: Boolean(PROXY_SECRET),
    insecureTls: SAP_INSECURE_TLS,
  });
});

app.post('/proxy', async (req, res) => {
  // --- shared secret check -------------------------------------------------
  const provided = req.get('x-proxy-secret') || '';
  if (!PROXY_SECRET) {
    return res.status(500).json({ error: 'PROXY_SECRET is not configured on the middleware' });
  }
  if (provided !== PROXY_SECRET) {
    log('Rejected request: invalid x-proxy-secret');
    return res.status(401).json({ error: 'Invalid or missing x-proxy-secret' });
  }

  const { url, method = 'GET', headers = {}, timeout = 30000, body } = req.body || {};

  if (!url || !isValidTarget(url)) {
    return res.status(400).json({ error: 'A valid http(s) `url` is required' });
  }
  if (!isAllowedTarget(url)) {
    const caller = [
      `host=${new URL(url).host}`,
      `origin=${req.get('origin') || 'none'}`,
      `referer=${req.get('referer') || 'none'}`,
      `ua=${(req.get('user-agent') || 'none').slice(0, 80)}`,
      `ip=${req.ip || req.socket?.remoteAddress || 'unknown'}`,
    ].join(' ');
    log(`Rejected request: target host is not allowed -> ${caller}`);
    log('   NOTE: this app only calls its configured DAM host. A foreign client is using this tunnel/secret.');
    return res.status(403).json({ error: 'SAP target host is not allowed by this middleware' });
  }

  const upperMethod = String(method).toUpperCase();
  const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(upperMethod);

  // Strip hop-by-hop / browser-managed headers the app may have sent.
  const outHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    if (/^(host|content-length|connection)$/i.test(k)) continue;
    outHeaders[k] = v;
  }
  if (!pickHeader(outHeaders, 'accept')) outHeaders.Accept = 'application/json';

  log(`-> ${upperMethod} ${url}`);
  if (VERBOSE) {
    log('   REQUEST HEADERS:', JSON.stringify(redactHeaders(outHeaders), null, 2));
    log('   REQUEST PAYLOAD:', formatCapturedBody(body));
  }

  try {
    // --- CSRF handshake for write operations ------------------------------
    if (isWrite && !pickHeader(outHeaders, 'x-csrf-token')) {
      try {
        const { token, cookie } = await fetchCsrf(url, outHeaders, timeout);
        if (token) outHeaders['X-CSRF-Token'] = token;
        if (cookie) outHeaders['Cookie'] = cookie;
      } catch (e) {
        log('CSRF fetch failed (continuing without token):', e.message);
      }
    }

    if (isWrite && !pickHeader(outHeaders, 'content-type')) {
      outHeaders['Content-Type'] = 'application/json';
    }

    const response = await axios.request({
      url,
      method: upperMethod,
      headers: outHeaders,
      data: requestData(body),
      timeout: parseInt(timeout, 10) || 30000,
      httpsAgent,
      responseType: 'text',
      transformResponse: [(d) => d],
      validateStatus: () => true,
      maxRedirects: 5,
    });

    const responseBody = stringifyBody(response.data);
    log(`<- ${response.status} ${upperMethod} ${url} (${responseBody.length} bytes)`);
    if (VERBOSE) {
      log('   RESPONSE HEADERS:', JSON.stringify(redactHeaders(response.headers), null, 2));
      log('   RESPONSE BODY:', formatCapturedBody(responseBody));
    }

    return res.status(200).json({
      status: response.status,
      headers: redactHeaders(response.headers),
      body: responseBody,
    });
  } catch (error) {
    const isTimeout = error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '');
    log('Proxy error:', error.code || '', error.message);
    const errorBody = JSON.stringify({
      error: isTimeout ? 'SAP request timed out' : 'Could not reach SAP',
      detail: error.message,
      code: error.code || null,
    });
    if (VERBOSE) log('   RESPONSE BODY:', formatCapturedBody(errorBody));
    return res.status(200).json({
      status: isTimeout ? 504 : 502,
      headers: {},
      body: errorBody,
    });
  }
});

app.use((error, _req, res, next) => {
  if (error && error.code === 'CORS_ORIGIN_DENIED') {
    return res.status(403).json({ error: error.message });
  }
  return next(error);
});

app.use((_req, res) => res.status(404).json({ error: 'Not found. Use POST /proxy or GET /health.' }));

if (require.main === module) {
  app.listen(PORT, () => {
    log(`SAP middleware listening on http://localhost:${PORT}`);
    log(`Allowed origins: ${ALLOWED_ORIGINS.join(', ')}`);
    log(`Allowed SAP targets: ${ALLOWED_TARGET_HOSTS.length ? ALLOWED_TARGET_HOSTS.join(', ') : 'all (not restricted)'}`);
    if (!PROXY_SECRET) log('WARNING: PROXY_SECRET is empty — set it in .env before exposing via ngrok.');
  });
}

module.exports = { app, requestData, sanitizeForLog, formatCapturedBody };
