import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const serverSource = readFileSync(new URL('../../middleware/server.js', import.meta.url), 'utf8');
const helpersStart = serverSource.indexOf('/** Preserve an explicitly supplied payload');
const helpersEnd = serverSource.indexOf('const PORT =');
if (helpersStart < 0 || helpersEnd < 0) throw new Error('Middleware helper functions were not found in server.js');

const loadHelpers = new Function(
  'Buffer',
  `${serverSource.slice(helpersStart, helpersEnd)}; return { requestData, sanitizeForLog, formatCapturedBody };`,
);
const { requestData, sanitizeForLog, formatCapturedBody } = loadHelpers(Buffer) as {
  requestData: (body: unknown) => unknown;
  sanitizeForLog: (body: unknown) => unknown;
  formatCapturedBody: (body: unknown) => string;
};

describe('SAP middleware request forwarding', () => {
  it('preserves a configured GET request body', () => {
    const body = '{"order":"210000000018"}';
    expect(requestData(body)).toBe(body);
  });

  it('leaves bodyless GET requests bodyless', () => {
    expect(requestData(undefined)).toBeUndefined();
  });

  it('formats complete request and response payloads without truncation', () => {
    const payload = { CHANGE: { QMNUM: '110000000034', ITEMS: Array.from({ length: 150 }, (_, i) => ({ POS: i })) } };
    const captured = formatCapturedBody(payload);
    expect(captured).toContain('110000000034');
    expect(captured).toContain('"POS": 149');
    expect(JSON.parse(captured)).toEqual(payload);
  });

  it('distinguishes missing bodies from empty payloads', () => {
    expect(formatCapturedBody(undefined)).toBe('[no body]');
    expect(formatCapturedBody({})).toBe('{}');
    expect(formatCapturedBody([])).toBe('[]');
  });

  it('redacts sensitive headers and nested payload values from capture only', () => {
    const source = {
      Authorization: 'Basic private',
      Cookie: 'session=private',
      nested: { password: 'private', value: 'visible' },
    };
    expect(sanitizeForLog(source)).toEqual({
      Authorization: '***redacted***',
      Cookie: '***redacted***',
      nested: { password: '***redacted***', value: 'visible' },
    });
    expect(source.Authorization).toBe('Basic private');
  });
});