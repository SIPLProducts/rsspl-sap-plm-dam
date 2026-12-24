import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { fetchNotificationDetail } from './sapNotificationFetch';
import { beginSapRequest, getSapActivity } from './sapActivity';
import type { SapApiConfig } from './sapConfig';
const config = { id: 'fetch', method: 'PUT', baseUrl: 'https://sap.test', endpointPath: '/dam/notification/notification', authType: 'None', timeout: '30000', bodyTemplate: '{"QMNUM":""}' } as SapApiConfig;
const deferred = <T,>() => { let resolve!: (v: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
const response = (body: string) => ({ ok: true, status: 200, json: async () => ({ status: 200, headers: {}, body }) });
beforeEach(() => localStorage.setItem('sap_session', JSON.stringify({ user: 'FETCH_USER' })));
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });
describe('Notification detail read activity', () => {
  it('shows Loading across the token and PUT without changing the request', async () => {
    const token = deferred<any>(); const detail = deferred<any>();
    const requests: any[] = [];
    const fetch = vi.fn((_url, options) => {
      if (!options?.body) return Promise.resolve(response(''));
      requests.push(JSON.parse(options.body));
      return requests.length === 1 ? token.promise : detail.promise;
    });
    vi.stubGlobal('fetch', fetch);
    const pending = fetchNotificationDetail(config, '456');
    expect(getSapActivity()).toBe('loading');
    token.resolve(response(''));
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(getSapActivity()).toBe('loading');
    const body = requests[1];
    expect(body.method).toBe('PUT');
    expect(JSON.stringify(body)).toContain('000000000456');
    detail.resolve(response('[{"QMNUM":"456","QMTXT":"Live"}]'));
    expect((await pending).row?.QMTXT).toBe('Live');
    expect(getSapActivity()).toBe('idle');
  });
  it('does not override an active Save and cleans up a failed detail reply', async () => {
    const endSave = beginSapRequest('write');
    const detail = deferred<any>();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(response('')).mockReturnValueOnce(detail.promise));
    const pending = fetchNotificationDetail(config, '456');
    expect(getSapActivity()).toBe('processing');
    detail.resolve(response('invalid json'));
    expect((await pending).row).toBeNull();
    expect(getSapActivity()).toBe('processing');
    endSave();
    expect(getSapActivity()).toBe('idle');
  });
  it('cleans up timeout or network failure without showing Saving', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')));
    expect((await fetchNotificationDetail(config, '456')).row).toBeNull();
    expect(getSapActivity()).toBe('idle');
  });
});
