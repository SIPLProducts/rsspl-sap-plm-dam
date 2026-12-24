import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSapActivity } from './sapActivity';
import { callSapViaProxy, type SapApiConfig } from './sapConfig';
import { callWorkOrderLookup } from './sapWorkOrderLookup';

const config = { id: 'activity-test', name: 'Activity test', baseUrl: 'http://sap-test.invalid',
  endpointPath: '/dam/workorder/order', method: 'GET', authType: 'None', timeout: '30000' } as SapApiConfig;

beforeEach(() => { localStorage.setItem('sap_session', JSON.stringify({ user: 'FETCH_USER' })); });
afterEach(() => { vi.unstubAllGlobals(); localStorage.removeItem('sap_session'); });

describe('activity at SAP transport boundaries', () => {
  it('waits for the complete shared response body, not just HTTP headers', async () => {
    let finish: (value: unknown) => void = () => {};
    const body = new Promise(resolve => { finish = resolve; });
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: () => body })));
    const pending = callSapViaProxy(config);
    await Promise.resolve();
    expect(getSapActivity()).toBe('loading');
    finish({ status: 200, headers: {}, body: '[{"AUFNR":"210000000340"}]' });
    expect((await pending).body).toBe('[{"AUFNR":"210000000340"}]');
    expect(getSapActivity()).toBe('idle');
  });

  it('cleans up shared network failure while preserving the existing error response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Test network failure'); }));
    expect((await callSapViaProxy(config)).status).toBe(500);
    expect(getSapActivity()).toBe('idle');
  });

  it('tracks the separate Work Order GET-body path through response parsing', async () => {
    let finish: (value: string) => void = () => {};
    const body = new Promise<string>(resolve => { finish = resolve; });
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, text: () => body })));
    const pending = callWorkOrderLookup(config, { ORDER: '210000000340' });
    expect(getSapActivity()).toBe('loading');
    finish('{"status":200,"headers":{},"body":"[]"}');
    expect((await pending).body).toBe('[]');
    expect(getSapActivity()).toBe('idle');
  });

  it('cleans up invalid JSON on the separate Work Order path', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, text: async () => '<html>error</html>' })));
    await expect(callWorkOrderLookup(config, { ORDER: '210000000340' })).rejects.toThrow('Could not reach the SAP middleware (got a web page instead of SAP data).');
    expect(getSapActivity()).toBe('idle');
  });
});