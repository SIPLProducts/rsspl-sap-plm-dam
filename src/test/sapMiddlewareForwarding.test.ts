import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { requestData } = require('../../middleware/requestData.js') as {
  requestData: (body: unknown) => unknown;
};
const { sanitizeForLog, formatCapturedBody } = require('../../middleware/requestData.js') as {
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