import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callWorkOrderLookup, normalizeWorkOrderLookupPayload, callProxyWithGetRawBody } from '@/lib/sapWorkOrderLookup';
import { setSapGatewayMode, type SapApiConfig } from '@/lib/sapConfig';

const config = { method: 'GET', baseUrl: 'https://sap.invalid', endpointPath: '/dam/workorder/order', authType: 'None' } as SapApiConfig;
beforeEach(() => { localStorage.clear(); setSapGatewayMode(true); });
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); setSapGatewayMode(null); });
const session = (user: unknown) => localStorage.setItem('sap_session', JSON.stringify({ user }));
const sender = () => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ status: 200, headers: {}, body: '[]' })));

describe('Work Order Fetch current user', () => {
  it('trims the current user and replaces all stale user keys', () => {
    session('  Current_User  ');
    expect(normalizeWorkOrderLookupPayload({ ORDER: ' 7001 ', ZUSER_ID: 'OLD', zuser_id: 'OTHER' })).toEqual({ order: '7001', ZUSER_ID: 'Current_User' });
  });
  it('resolves the user again at submission after a session change', async () => {
    session('FIRST');
    const payload = normalizeWorkOrderLookupPayload({ order: '7001' });
    session('SECOND');
    const fetch = sender();
    await callWorkOrderLookup(config, payload);
    expect(JSON.parse(JSON.parse(String(fetch.mock.calls[0][1]?.body)).body)).toEqual({ order: '7001', ZUSER_ID: 'SECOND' });
  });
  for (const raw of [null, 'broken', '{}', '{"user":"  "}', '{"user":123}', '[]']) {
    it(`blocks Fetch without a valid SAP user: ${raw}`, async () => {
      if (raw !== null) localStorage.setItem('sap_session', raw);
      const fetch = sender();
      await expect(callWorkOrderLookup(config, { order: '7001', ZUSER_ID: 'TEMPLATE' })).rejects.toThrow('Sign in with your SAP account');
      expect(fetch).not.toHaveBeenCalled();
    });
  }
  it('leaves generic GET bodies and Order Type reads independent of the user requirement', async () => {
    const fetch = sender();
    await callProxyWithGetRawBody(config, { WORD_TYPE: 'ZM01' });
    expect(JSON.parse(JSON.parse(String(fetch.mock.calls[0][1]?.body)).body)).toEqual({ WORD_TYPE: 'ZM01' });
  });
});