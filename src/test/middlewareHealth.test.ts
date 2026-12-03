import { describe, it, expect } from 'vitest';
import { MIDDLEWARE_PRESETS, applyPortToUrl, isReservedPort, checkMiddlewareHealth } from '@/lib/middlewareHealth';

describe('middleware ports', () => {
  it('uses dedicated DAM ports DEV 3009, QAS 3011, PRD 3013', () => {
    expect(MIDDLEWARE_PRESETS.map(p => [p.env, p.port])).toEqual([['DEV', '3009'], ['QAS', '3011'], ['PRD', '3013']]);
  });
  it('flags PR Hub ports 3010 and 3012 as reserved', () => {
    expect(isReservedPort('3010')).toBe(true);
    expect(isReservedPort('3012')).toBe(true);
    expect(isReservedPort('3013')).toBe(false);
  });
  it('builds the internal loopback middleware URL from the port', () => {
    expect(applyPortToUrl('http://127.0.0.1:3009', '3013')).toBe('http://127.0.0.1:3013');
    expect(applyPortToUrl('/', '3013')).toBe('http://127.0.0.1:3013');
  });
});

describe('checkMiddlewareHealth', () => {
  it('reports online with port and version', async () => {
    const f = (async () => new Response(JSON.stringify({ ok: true, port: 3011, version: '1.1.0' }), { status: 200 })) as typeof fetch;
    const r = await checkMiddlewareHealth('http://x:3011', 1000, f);
    expect(r).toMatchObject({ online: true, port: 3011, version: '1.1.0' });
  });
  it('reports offline on network failure', async () => {
    const f = (async () => { throw new TypeError('fail'); }) as typeof fetch;
    expect((await checkMiddlewareHealth('http://x', 1000, f)).online).toBe(false);
  });
});
