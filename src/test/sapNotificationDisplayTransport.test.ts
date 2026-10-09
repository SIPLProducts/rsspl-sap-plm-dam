import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callNotificationDisplay, selectNotificationDisplayConfig, fetchNotificationDisplayData, notificationReadSettingsDiffer } from '@/lib/sapNotifications';
import type { SapReadDiagnostic } from '@/lib/sapReadDiagnostics';
import { callSapViaProxy, saveSapConfigs, type SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: () => ({ order: () => ({ then: (resolve: (value: unknown) => unknown) => resolve({ error: new Error('offline') }), limit: async () => ({ data: [] }) }) }) }) },
}));

const config: SapApiConfig = {
  id: 'read', name: 'Get Notifications', method: 'GET', status: 'Active',
  baseUrl: 'https://sap.test', endpointPath: '/notification', authType: '', username: '', password: '',
  sapClient: '', timeout: '100', connectionMode: 'Via Proxy Server', connectionModeUrl: 'https://proxy.test', connectionModePassword: '',
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify({ status, headers: {}, body }), { headers: { 'Content-Type': 'application/json' } });

beforeEach(() => localStorage.clear());
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });

describe('Notification Display request parity', () => {
  it('identifies unsaved test settings without exposing their values', () => {
    expect(notificationReadSettingsDiffer(config, { ...config }, '')).toBe(false);
    expect(notificationReadSettingsDiffer(config, { ...config, timeout: '200' }, '')).toBe(true);
    expect(notificationReadSettingsDiffer(config, config, '{"filter":"test"}')).toBe(true);
    expect(notificationReadSettingsDiffer({ ...config, bodyTemplate: '{"filter":"test"}' }, { ...config, bodyTemplate: '{"filter":"test"}' }, '{ "filter": "test" }')).toBe(false);
  });

  it('captures only safe boundary metadata for a successful complete response', async () => {
    const rows = [{ notificationNumber: '123', notification: { qmtxt: 'Private business data' } }];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(rows)));
    const diagnostic = vi.fn();
    await callNotificationDisplay(config, undefined, diagnostic);
    expect(diagnostic).toHaveBeenCalledWith(expect.objectContaining({ configId: 'read', sapTimeoutMs: 100, browserDeadlineMs: 5100, outcome: 'success', stage: 'completed', sapStatus: 200, proxyStatus: 200 }));
    const captured = JSON.stringify(diagnostic.mock.calls);
    expect(captured).not.toContain('Private business data');
    expect(captured).not.toContain('https://');
    expect(captured).not.toContain('headers"');
  });

  it('distinguishes stalled body transfer from waiting for headers', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, options: RequestInit) => Promise.resolve({
      ok: true, status: 200, json: () => new Promise((_resolve, reject) => {
        options.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
    })));
    const diagnostic = vi.fn();
    const result = callNotificationDisplay(config, undefined, diagnostic);
    await vi.advanceTimersByTimeAsync(5100);
    expect(await result).toMatchObject({ status: 504 });
    expect(diagnostic).toHaveBeenCalledWith(expect.objectContaining({ stage: 'reading-response', outcome: 'browser-timeout', proxyStatus: 200 }));
  });

  it('preserves a successful read when its diagnostic consumer throws', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply('[]')));
    expect(await callNotificationDisplay(config, undefined, () => { throw new Error('diagnostic only'); })).toMatchObject({ status: 200, body: '[]' });
  });

  it('separates invalid proxy JSON and middleware/SAP errors', async () => {
    const diagnostics: SapReadDiagnostic[] = [];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('<html>gateway error</html>')).mockResolvedValueOnce(reply({ error: 'SAP request timed out' }, 504)));
    await callNotificationDisplay(config, undefined, value => diagnostics.push(value));
    await callNotificationDisplay(config, undefined, value => diagnostics.push(value));
    expect(diagnostics.map(value => value.outcome)).toEqual(['invalid-response', 'sap-error']);
  });

  it('prefers the exact list endpoint over details and ignores inactive/non-GET entries', () => {
    expect(selectNotificationDisplayConfig([
      { ...config, id: 'detail', name: 'Display Notification' },
      { ...config, id: 'inactive', status: 'Inactive' },
      { ...config, id: 'post', method: 'POST' }, config,
    ])?.id).toBe('read');
  });

  it('uses the same bodyless GET transport and no token Fetch header for Settings/Display', async () => {
    const fetch = vi.fn().mockResolvedValue(reply('[]'));
    vi.stubGlobal('fetch', fetch);
    await callNotificationDisplay(config);
    const payload = JSON.parse(fetch.mock.calls[0][1].body);
    expect(payload).toMatchObject({ method: 'GET', timeout: 100, url: 'https://sap.test/notification' });
    expect(payload.headers).not.toHaveProperty('X-CSRF-Token');
    expect(payload).not.toHaveProperty('body');
    await callSapViaProxy(config);
    expect(JSON.parse(fetch.mock.calls[1][1].body).headers['X-CSRF-Token']).toBe('Fetch');
  });

  it('unwraps complete nested response bodies and explicitly provided GET payloads', async () => {
    const rows = [{ notificationNumber: '123', notification: { qmtxt: 'SAP response' } }];
    const fetch = vi.fn().mockResolvedValue(reply(rows));
    vi.stubGlobal('fetch', fetch);
    const result = await callNotificationDisplay(config, { requested: 'live' });
    expect(JSON.parse(result.body)).toEqual(rows);
    expect(JSON.parse(fetch.mock.calls[0][1].body).body).toEqual({ requested: 'live' });
  });

  it('forwards the saved GET template and normalizes actual list rows', async () => {
    saveSapConfigs([{ ...config, bodyTemplate: '{"filter":"entered"}' }]);
    const fetch = vi.fn().mockResolvedValue(reply([{ notificationNumber: '123', notification: { qmtxt: 'Live' } }]));
    vi.stubGlobal('fetch', fetch);
    const result = await fetchNotificationDisplayData();
    expect(result.rows[0].Description).toBe('Live');
    expect(JSON.parse(fetch.mock.calls[0][1].body).body).toEqual({ filter: 'entered' });
  });

  it('rejects invalid saved templates before making a SAP request', async () => {
    saveSapConfigs([{ ...config, bodyTemplate: '{invalid}' }]);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(fetchNotificationDisplayData()).rejects.toThrow('not valid JSON');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps bounded waiting and distinguishes read timeouts from uncertain writes without retries', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn((_url: string, options: RequestInit) => new Promise<Response>((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }));
    vi.stubGlobal('fetch', fetch);
    const read = callNotificationDisplay(config);
    await vi.advanceTimersByTimeAsync(5100);
    expect(await read).toMatchObject({ status: 504, body: expect.stringContaining('read request timed out') });
    const write = callSapViaProxy({ ...config, method: 'POST' }, {});
    await vi.advanceTimersByTimeAsync(5200);
    expect(await write).toMatchObject({ status: 504, body: expect.stringContaining('write outcome may be unconfirmed') });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('accepts slow responses before the deadline and preserves SAP errors', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(resolve => setTimeout(() => resolve(reply({ error: 'SAP rejected read' }, 503)), 5000))));
    const result = callNotificationDisplay(config);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await result).toMatchObject({ status: 503, body: '{"error":"SAP rejected read"}' });
  });
});