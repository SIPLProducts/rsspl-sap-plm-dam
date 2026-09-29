'use strict';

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

module.exports = { requestData, sanitizeForLog, formatCapturedBody };