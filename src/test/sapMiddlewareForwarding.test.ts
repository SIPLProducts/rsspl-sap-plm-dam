import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { requestData } = require('../../middleware/requestData.js') as {
  requestData: (body: unknown) => unknown;
};

describe('SAP middleware request forwarding', () => {
  it('preserves a configured GET request body', () => {
    const body = '{"order":"210000000018"}';
    expect(requestData(body)).toBe(body);
  });

  it('leaves bodyless GET requests bodyless', () => {
    expect(requestData(undefined)).toBeUndefined();
  });
});