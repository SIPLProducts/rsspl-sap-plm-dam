import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { buildNotificationFetchBody, callNotificationFetch, fetchNotificationDetail, pickNotificationFetchConfig } from '@/lib/sapNotificationFetch';
import { getSapActivity } from '@/lib/sapActivity';
import type { SapApiConfig } from '@/lib/sapConfig';
const config = { id: 'fetch', method: 'PUT', status: 'Active', endpointPath: '/dam/notification/notification', bodyTemplate: '{"qmnum":"old","zuser_id":"stale","OTHER":"keep"}' } as SapApiConfig;
const response = (body = '') => ({ ok: true, status: 200, json: async () => ({ status: 200, headers: { 'x-csrf-token': 'token', 'set-cookie': ['sid=test; Path=/'] }, body }) });
const session = (user: unknown) => localStorage.setItem('sap_session', JSON.stringify({ user }));
beforeEach(() => { localStorage.clear(); session(' FETCH_USER '); });
afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });
describe('Fetch Notification user ID', () => {
  it('overrides case-variant samples and preserves fields, padding and template', () => {
    expect(buildNotificationFetchBody(config, ' 615 ')).toEqual({ qmnum: '000000000615', OTHER: 'keep', ZUSER_ID: 'FETCH_USER' });
    expect(JSON.parse(config.bodyTemplate!).zuser_id).toBe('stale');
  });
  it('selects only the detail contract, not actions or Change', () => {
    expect(pickNotificationFetchConfig([{ ...config, bodyTemplate: '{"ACTION":"COMPLETE","QMNUM":""}' }, { ...config, bodyTemplate: '{"CHANGE":{"QMNUM":""}}' }, config])).toBe(config);
  });
  it.each([null, {}, { user: '' }, { user: '  ' }, { user: 12 }, { user: [] }])('blocks invalid session %j before any request', async value => {
    localStorage.setItem('sap_session', JSON.stringify(value));
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    await expect(callNotificationFetch(config, { QMNUM: '615' })).rejects.toThrow('Sign in with your SAP account');
    expect(fetch).not.toHaveBeenCalled(); expect(getSapActivity()).toBe('idle');
  });
  it('blocks malformed session', async () => {
    localStorage.setItem('sap_session', '{');
    await expect(callNotificationFetch(config, {})).rejects.toThrow('Sign in');
  });
  it('uses latest session after token handshake and preserves raw Settings values and result', async () => {
    const sent: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
      if (!options?.body) return response();
      sent.push(JSON.parse(options.body));
      if (sent.length === 1) { session('LATEST'); return response(); }
      return response('[{"QMNUM":"615","QMTXT":"Live"}]');
    }));
    const payload = { QMNUM: '615', ZUSER_ID: 'TYPED', zuser_id: 'old', EXTRA: 'keep' };
    const result = await callNotificationFetch(config, payload);
    expect(sent[1].body).toEqual({ QMNUM: '615', EXTRA: 'keep', ZUSER_ID: 'LATEST' });
    expect(JSON.stringify(sent[1])).toContain('token');
    expect(JSON.stringify(sent[1])).toContain('sid=test');
    expect(payload.ZUSER_ID).toBe('TYPED'); expect(result.status).toBe(200); expect(result.body).toContain('Live');
    expect(getSapActivity()).toBe('idle');
  });
  it('stops after logout during token fetch', async () => {
    const sent: any[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => {
      if (options?.body) { sent.push(JSON.parse(options.body)); localStorage.removeItem('sap_session'); }
      return response();
    }));
    await expect(fetchNotificationDetail(config, '615')).rejects.toThrow('Sign in');
    expect(sent).toHaveLength(1); expect(getSapActivity()).toBe('idle');
  });
});
