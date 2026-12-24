import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callWorkOrderLookup, normalizeWorkOrderLookupPayload } from '@/lib/sapWorkOrderLookup';
import { setSapGatewayMode, type SapApiConfig } from '@/lib/sapConfig';

const config: SapApiConfig = {
  id: 'detail', name: 'Work Order Detail', baseUrl: 'http://sap.example',
  endpointPath: '/dam/workorder/order?sap-client=300', method: 'GET', authType: 'Basic Auth',
  username: 'user', password: 'pass', connectionMode: 'Via Proxy Server',
  connectionModeUrl: 'https://middleware.example', connectionModePassword: 'secret',
  sapClient: '300', timeout: '30000', status: 'Active', fields: [],
};

beforeEach(() => { setSapGatewayMode(true); localStorage.setItem('sap_session', JSON.stringify({ user: 'FETCH_USER' })); });
afterEach(() => { vi.restoreAllMocks(); setSapGatewayMode(null); localStorage.removeItem('sap_session'); });

describe('Work Order detail lookup request', () => {
  it('uses the entered order directly without a hardcoded fallback or padding', () => {
    expect(normalizeWorkOrderLookupPayload({ order: ' 210000000015 ' })).toEqual({ order: '210000000015', ZUSER_ID: 'FETCH_USER' });
    expect(normalizeWorkOrderLookupPayload({ AUFNR: '7001' })).toEqual({ order: '7001', ZUSER_ID: 'FETCH_USER' });
    expect(normalizeWorkOrderLookupPayload({})).toEqual({ order: '', ZUSER_ID: 'FETCH_USER' });
  });

  it('sends the configured GET URL, JSON body, headers, and proxy authentication', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      status: 200,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify([{ AUFNR: '210000000018' }]),
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

    const result = await callWorkOrderLookup(config, { order: ' 210000000018 ' });
    const [, request] = fetchMock.mock.calls[0];
    const proxyPayload = JSON.parse(String(request?.body));

    // Browser goes to the same-origin server gateway; the proxy secret is added server-side.
    expect(fetchMock).toHaveBeenCalledWith('/api/sap/proxy', expect.objectContaining({ method: 'POST' }));
    expect((request?.headers as Record<string, string>)['x-proxy-secret']).toBeUndefined();
    expect(proxyPayload).toMatchObject({
      url: 'http://sap.example/dam/workorder/order?sap-client=300',
      method: 'GET',
      body: '{"order":"210000000018","ZUSER_ID":"FETCH_USER"}',
    });
    expect(proxyPayload.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: expect.stringMatching(/^Basic /),
    });
    expect(proxyPayload.headers['X-CSRF-Token']).toBeUndefined();
    expect(result.status).toBe(200);
  });

  it('surfaces proxy errors instead of reporting an empty SAP result', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(
      JSON.stringify({ error: 'Invalid or missing x-proxy-secret' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    ));

    await expect(callWorkOrderLookup(config, { order: '210000000018' }))
      .rejects.toThrow('Invalid or missing x-proxy-secret');
  });

  it('without a DAM server, calls the saved middleware URL directly with the proxy secret', async () => {
    setSapGatewayMode(false);
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ status: 200, data: {} }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    await callWorkOrderLookup(config, { order: '7001' }).catch(() => undefined);
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toBe('https://middleware.example/proxy');
    expect(request?.headers).toEqual({ 'Content-Type': 'application/json', 'x-proxy-secret': 'secret', 'ngrok-skip-browser-warning': 'true' });
  });
});
