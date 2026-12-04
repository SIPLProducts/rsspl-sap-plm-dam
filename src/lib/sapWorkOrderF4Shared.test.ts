import { describe, it, expect, vi, beforeEach } from 'vitest';
const call = vi.fn();
vi.mock('@/lib/sapConfig', () => ({
  callSapViaProxySilent: (...a: unknown[]) => call(...a),
  fetchMiddlewareSettings: async () => {}, fetchSapConfigs: async () => {}, fetchSapSystems: async () => {},
  loadSapConfigs: () => [], findActiveConfig: () => ({ method: 'GET', endpointPath: '/f4_help_funct/f4', timeout: '30000', status: 'Active' }),
}));
import { fetchWorkOrderF4Options, resetWorkOrderF4Cache } from '@/lib/sapWorkOrderF4';
const body = JSON.stringify({ ilart: [{ value: '001', label: 'Corrective' }], revnr: [{ value: 'PM2026', label: 'r' }], ekorg: [{ value: '3000', label: 'REEL' }] });

describe('Work Order F4 shared read', () => {
  beforeEach(() => { call.mockReset(); resetWorkOrderF4Cache(); });
  it('three fields use one SAP request', async () => {
    call.mockResolvedValue({ status: 200, body });
    const [a, b, c] = await Promise.all(['ilart', 'revnr', 'ekorg'].map(fetchWorkOrderF4Options));
    expect(call).toHaveBeenCalledTimes(1);
    expect([a[0].value, b[0].value, c[0].value]).toEqual(['001', 'PM2026', '3000']);
  });
  it('waits at least 120 seconds', async () => {
    call.mockResolvedValue({ status: 200, body });
    await fetchWorkOrderF4Options('ekorg');
    expect(call.mock.calls[0][0].timeout).toBe('120000');
  });
  it('a timeout is not cached; retry asks SAP again', async () => {
    call.mockResolvedValueOnce({ status: 504, body: 'x' }).mockResolvedValueOnce({ status: 200, body });
    await expect(fetchWorkOrderF4Options('ekorg')).rejects.toThrow('took too long');
    expect((await fetchWorkOrderF4Options('ekorg'))[0].value).toBe('3000');
    expect(call).toHaveBeenCalledTimes(2);
  });
  it('a successful list is reused without asking SAP again', async () => {
    call.mockResolvedValue({ status: 200, body });
    await fetchWorkOrderF4Options('ekorg');
    await fetchWorkOrderF4Options('revnr');
    expect(call).toHaveBeenCalledTimes(1);
  });
});
