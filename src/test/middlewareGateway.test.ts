import { describe, it, expect, vi } from 'vitest';
import { resolveProxyEndpoint, isLoopbackMiddlewareUrl } from '@/lib/sapConfig';
import { healthUrl, applyPortToUrl } from '@/lib/middlewareHealth';
import { createSapGateway, isLoopbackUrl } from '../../server/sapGateway.mjs';

describe('browser side', () => {
  it('every SAP call goes to the same-origin server gateway, never to 127.0.0.1', () => {
    expect(resolveProxyEndpoint('http://127.0.0.1:3013')).toBe('/api/sap/proxy');
    expect(resolveProxyEndpoint('')).toBe('/api/sap/proxy');
  });
  it('health is checked server-side for the typed loopback URL', () => {
    expect(healthUrl('http://127.0.0.1:3011')).toBe('/api/sap/health?url=http%3A%2F%2F127.0.0.1%3A3011');
    expect(healthUrl('https://pulse.enviroos.com')).toBe('/api/sap/health');
  });
  it('port presets give http://127.0.0.1:<port>', () => {
    expect(applyPortToUrl('/api/proxy', '3013')).toBe('http://127.0.0.1:3013');
    expect(applyPortToUrl('https://pulse.enviroos.com', '3009')).toBe('http://127.0.0.1:3009');
    expect(applyPortToUrl('http://127.0.0.1:3009', '3011')).toBe('http://127.0.0.1:3011');
  });
  it('only loopback addresses count as internal', () => {
    expect(isLoopbackMiddlewareUrl('http://127.0.0.1:3013')).toBe(true);
    expect(isLoopbackMiddlewareUrl('http://10.150.1.126:3013')).toBe(false);
    expect(isLoopbackUrl('http://127.0.0.1.evil.com:3013')).toBe(false);
  });
});

const reply = (status: number, body: unknown) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });
const ok = (body: unknown) => reply(200, body);

describe('server gateway', () => {
  const env = { SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'svc', SUPABASE_ANON_KEY: 'anon' };
  const routes = (calls: any[]) => vi.fn(async (url: string, init: any = {}) => {
    calls.push({ url, init });
    if (url.includes('sap_middleware_settings')) return ok([{ middleware_url: 'http://127.0.0.1:3013', proxy_secret: 'S3' }]);
    if (url.includes('sap_systems')) return ok([{ is_active: true, username: 'TECH', password: 'PW' }]);
    if (url.endsWith('/auth/v1/user')) return init.headers.Authorization === 'Bearer good' ? ok({ id: 'u' }) : reply(401, {});
    if (url.endsWith('/proxy')) return ok({ status: 200, body: '[]' });
    return ok({ ok: true, port: 3013, version: '1' });
  });

  it('forwards the unchanged envelope to the saved loopback middleware with the server-held secret and credentials', async () => {
    const calls: any[] = [];
    const gw = createSapGateway(env, routes(calls));
    const envelope = { url: 'http://10.150.1.21:8103/dam/x', method: 'POST', headers: { Authorization: 'Basic browser' }, body: { A: 1 }, timeout: 30000 };
    const r = await gw.proxy({ authorization: 'Bearer good', bodyText: JSON.stringify(envelope) });
    expect(r.status).toBe(200);
    const sent = calls.find(c => c.url === 'http://127.0.0.1:3013/proxy');
    expect(sent.init.headers['x-proxy-secret']).toBe('S3');
    const fwd = JSON.parse(sent.init.body);
    expect(fwd.body).toEqual({ A: 1 });
    expect(fwd.method).toBe('POST');
    expect(fwd.headers.Authorization).toBe(`Basic ${Buffer.from('TECH:PW').toString('base64')}`);
  });

  it('rejects calls without a valid session', async () => {
    const gw = createSapGateway(env, routes([]));
    const r = await gw.proxy({ authorization: '', bodyText: '{"url":"x"}' });
    expect(r.status).toBe(401);
  });

  it('refuses a non-loopback middleware URL', async () => {
    const gw = createSapGateway({ ...env, MIDDLEWARE_URL: 'https://pulse.enviroos.com' }, routes([]));
    const r = await gw.proxy({ authorization: 'Bearer good', bodyText: '{"url":"http://sap/x"}' });
    expect(r.status).toBe(502);
  });

  it('health checks the middleware from the server', async () => {
    const gw = createSapGateway(env, routes([]));
    const r = await gw.health({ authorization: 'Bearer good', url: 'http://127.0.0.1:3011' });
    expect(r.json.ok).toBe(true);
    expect(r.json.middlewareUrl).toBe('http://127.0.0.1:3011');
  });
});
