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
const { randomUUID } = require('crypto');

/** Preserve an explicitly supplied payload for any HTTP method, including GET. */
function requestData(body) {
  return body === undefined ? undefined : body;
}

const REDACTED = '***redacted***';
const SENSITIVE_KEY = /authorization|cookie|secret|password|token/i;
const LOG_SENSITIVE_KEY = /authorization|cookie|secret|password|passwd|token|api[-_ ]?key|credential/i;

/** Redact URL credentials and credential-like query parameters in log copies only. */
function redactLogUrl(value) {
  try {
    const url = new URL(value);
    if (url.username) url.username = REDACTED;
    if (url.password) url.password = REDACTED;
    for (const key of [...url.searchParams.keys()]) {
      if (LOG_SENSITIVE_KEY.test(key)) url.searchParams.set(key, REDACTED);
    }
    return url.toString();
  } catch {
    return '[invalid URL]';
  }
}

/** Keep non-JSON SAP responses readable without exposing common credential formats. */
function redactLogText(value) {
  return String(value)
    .replace(/https?:\/\/[^\s<>"']+/gi, (url) => redactLogUrl(url))
    .replace(/(<(?:[\w.-]+:)?([\w.-]*(?:authorization|cookie|secret|password|passwd|token|api[-_]?key|credential)[\w.-]*)\b[^>]*>)[\s\S]*?(<\/(?:[\w.-]+:)?\2\s*>)/gi, `$1${REDACTED}$3`)
    .replace(/\b(Basic|Bearer)\s+[A-Za-z0-9+/=._~-]+/gi, `$1 ${REDACTED}`)
    .replace(/((?:authorization|(?:set-)?cookie|[\w.-]*(?:secret|password|passwd|token|api[-_ ]?key|credential)[\w.-]*)\s*[:=]\s*)("[^"\r\n]*"|'[^'\r\n]*'|[^\r\n<,;&]+)/gi, `$1${REDACTED}`);
}

function sanitizeLogValue(value, ancestors = new WeakSet()) {
  if (typeof value === 'string') {
    if (/^\s*[\[{]/.test(value)) {
      try { return sanitizeLogValue(JSON.parse(value), ancestors); } catch { /* Non-JSON text stays text. */ }
    }
    return redactLogText(value);
  }
  if (Buffer.isBuffer(value)) return sanitizeLogValue(value.toString('utf8'), ancestors);
  if (value === null || typeof value !== 'object') return value;
  if (ancestors.has(value)) return '[Circular]';
  ancestors.add(value);
  const result = Array.isArray(value)
    ? value.map((item) => sanitizeLogValue(item, ancestors))
    : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, LOG_SENSITIVE_KEY.test(key) ? REDACTED : sanitizeLogValue(item, ancestors)]));
  ancestors.delete(value);
  return result;
}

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

/** Produce an untruncated capture; only credential content is replaced. */
function formatCapturedBody(body) {
  if (body === undefined) return '[no body]';
  try {
    const sanitized = sanitizeLogValue(body);
    return typeof sanitized === 'string' ? sanitized : JSON.stringify(sanitized, null, 2);
  } catch {
    return '[capture unavailable: formatting failed]';
  }
}

const PORT = parseInt(process.env.PORT || '3009', 10);
const PROXY_SECRET = process.env.PROXY_SECRET || '';
const SAP_INSECURE_TLS = String(process.env.SAP_INSECURE_TLS).toLowerCase() === 'true';
const VERBOSE = process.env.VERBOSE === undefined || String(process.env.VERBOSE).trim().toLowerCase() === 'true';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const ALLOWED_TARGET_HOSTS = (process.env.ALLOWED_TARGET_HOSTS || '')
  .split(',')
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

const app = express();

// Correlate every proxy request, including rejections before SAP is contacted.
app.use((req, res, next) => {
  req.capture = { id: randomUUID(), started: Date.now() };
  const originalJson = res.json;
  res.json = function capturedJson(value) {
    if (!req.sapResponseCaptured && (req.path === '/proxy' || req.path === '/api/proxy/proxy')) {
      capture(req.capture, 'MIDDLEWARE RESPONSE (not a SAP response)', { status: res.statusCode }, value);
    }
    return originalJson.call(this, value);
  };
  next();
});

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
    allowedHeaders: ['content-type', 'x-proxy-secret', 'authorization', 'ngrok-skip-browser-warning'],
  })
);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function redactHeaders(headers = {}) {
  return sanitizeForLog(headers);
}

function log(...args) {
  try { console.log(new Date().toISOString(), ...args.map((arg) => typeof arg === 'string' ? redactLogText(arg) : sanitizeLogValue(arg))); } catch { /* Logging must never interrupt SAP forwarding. */ }
}

function capture(context, label, metadata, body) {
  if (!VERBOSE) return;
  try {
    log(`[${context.id}] ${label} (${Date.now() - context.started} ms):`, formatCapturedBody(metadata));
    log(`[${context.id}] ${label} BODY:`, formatCapturedBody(body));
  } catch { /* Preserve transport even if logging fails. */ }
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
async function fetchCsrf(url, headers, timeout, context) {
  const csrfHeaders = { ...headers, 'X-CSRF-Token': 'Fetch' };
  delete csrfHeaders['Content-Type'];
  delete csrfHeaders['content-type'];

  capture(context, 'CSRF REQUEST', { method: 'GET', url: redactLogUrl(url), headers: csrfHeaders }, undefined);
  let res;
  try {
    res = await axios.request({
      url,
      method: 'GET',
      headers: csrfHeaders,
      timeout,
      httpsAgent,
      validateStatus: () => true,
      maxRedirects: 0,
    });
  } catch (error) {
    capture(context, 'CSRF ERROR (no SAP response unless attached)', { code: error.code, message: error.message, status: error.response?.status }, error.response?.data);
    throw error;
  }
  capture(context, 'CSRF RESPONSE', { status: res.status, headers: res.headers }, res.data);

  const token = pickHeader(res.headers, 'x-csrf-token');
  const setCookie = res.headers['set-cookie'] || [];
  const cookie = Array.isArray(setCookie)
    ? setCookie.map((c) => String(c).split(';')[0]).join('; ')
    : String(setCookie).split(';')[0];

  log(`[${context.id}] CSRF fetch -> status ${res.status}, token=${token ? 'yes' : 'no'}, cookies=${cookie ? 'yes' : 'no'}`);
  return { token, cookie };
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

app.get(['/health', '/api/proxy/health'], (_req, res) => {
  res.json({
    ok: true,
    service: 'sap-local-middleware',
    port: PORT,
    version: require('./package.json').version || '1.0.0',
    time: new Date().toISOString(),
    secretConfigured: Boolean(PROXY_SECRET),
    insecureTls: SAP_INSECURE_TLS,
  });
});

app.post(['/proxy', '/api/proxy/proxy'], async (req, res) => {
  const context = req.capture;
  capture(context, 'INCOMING PROXY REQUEST', { method: req.body?.method || 'GET', url: req.body?.url ? redactLogUrl(req.body.url) : undefined, headers: req.body?.headers }, req.body?.body);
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

  log(`[${context.id}] -> ${upperMethod} ${redactLogUrl(url)}`);

  try {
    // --- CSRF handshake for write operations ------------------------------
    if (isWrite && !pickHeader(outHeaders, 'x-csrf-token')) {
      try {
        const { token, cookie } = await fetchCsrf(url, outHeaders, timeout, context);
        if (token) outHeaders['X-CSRF-Token'] = token;
        if (cookie) outHeaders['Cookie'] = cookie;
      } catch (e) {
        log(`[${context.id}] CSRF fetch failed (continuing without token):`, e.message);
      }
    }

    if (isWrite && !pickHeader(outHeaders, 'content-type')) {
      outHeaders['Content-Type'] = 'application/json';
    }

    capture(context, 'SAP REQUEST PAYLOAD', { method: upperMethod, url: redactLogUrl(url), headers: outHeaders, timeout }, body);
    const forwardedBodySize = body === undefined ? 0 : (typeof body === 'string' ? body : JSON.stringify(body)).length;
    log(`[${context.id}] BODY FORWARDED: ${body === undefined ? 'no' : 'yes'} (${forwardedBodySize} chars, ${upperMethod})`);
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
    log(`[${context.id}] <- ${response.status} ${upperMethod} ${redactLogUrl(url)} (${responseBody.length} characters, ${Date.now() - context.started} ms)`);
    capture(context, 'SAP RESPONSE', { status: response.status, headers: response.headers }, responseBody);
    req.sapResponseCaptured = true;

    return res.status(200).json({
      status: response.status,
      headers: redactHeaders(response.headers),
      body: responseBody,
    });
  } catch (error) {
    const isTimeout = error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '');
    log(`[${context.id}] Proxy error:`, error.code || '', error.message);
    capture(context, 'SAP TRANSPORT ERROR', { code: error.code, message: error.message, status: error.response?.status, headers: error.response?.headers }, error.response?.data);
    const errorBody = JSON.stringify({
      error: isTimeout ? 'SAP request timed out' : 'Could not reach SAP',
      detail: error.message,
      code: error.code || null,
    });
    return res.status(200).json({
      status: isTimeout ? 504 : 502,
      headers: {},
      body: errorBody,
    });
  }
});

app.use((error, req, res, next) => {
  capture(req.capture, 'MIDDLEWARE ERROR', { code: error?.code, message: error?.message, status: error?.status || 500 }, undefined);
  if (error && error.code === 'CORS_ORIGIN_DENIED') {
    return res.status(403).json({ error: error.message });
  }
  return next(error);
});

// Optional: serve the built web app from the same server (STATIC_DIR=../dist),
// so the browser reaches /proxy on the same address and no tunnel is needed.
const path = require('path');
const fs = require('fs');
const STATIC_DIR = process.env.STATIC_DIR ? path.resolve(__dirname, process.env.STATIC_DIR) : '';
if (STATIC_DIR && fs.existsSync(path.join(STATIC_DIR, 'index.html'))) {
  app.use(express.static(STATIC_DIR, { index: false, maxAge: '1h' }));
  app.get(/^\/(?!proxy|health).*/, (_req, res) => res.sendFile(path.join(STATIC_DIR, 'index.html')));
}

app.use((_req, res) => res.status(404).json({ error: 'Not found. Use POST /proxy or GET /health.' }));

if (require.main === module) {
  app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
    if (STATIC_DIR) log(`Serving web app from ${STATIC_DIR}`);
    log(`SAP middleware listening on http://localhost:${PORT}`);
    log(`Full request/response capture: ${VERBOSE ? 'ENABLED (business data is logged; credentials redacted)' : 'DISABLED (VERBOSE=false)'}`);
    log(`Allowed origins: ${ALLOWED_ORIGINS.join(', ')}`);
    log(`Allowed SAP targets: ${ALLOWED_TARGET_HOSTS.length ? ALLOWED_TARGET_HOSTS.join(', ') : 'all (not restricted)'}`);
    if (!PROXY_SECRET) log('WARNING: PROXY_SECRET is empty — set it in .env before exposing via ngrok.');
  });
}

module.exports = { app, requestData, sanitizeForLog, formatCapturedBody };
