import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SapSystemsTab } from '@/components/sap/SapSystemsTab';

const mocks = vi.hoisted(() => ({
  call: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn(), save: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error, warning: mocks.warning } }));
vi.mock('@/lib/sapConfig', () => {
  const system = { id: 'test-system', name: 'Test', environment: 'QAS', baseUrl: 'https://sap.example.test', sapClient: '300', username: 'test-user', password: '', description: '', isActive: true };
  return {
    fetchSapSystems: async () => [system], loadSapSystems: () => [system],
    getActiveSapSystem: () => 'QAS', loadMiddlewareSettings: () => ({ middlewareUrl: 'https://middleware.example.test', timeout: '30000' }),
    callSapViaProxy: mocks.call, upsertSapSystem: mocks.save, deleteSapSystem: vi.fn(),
    saveSapSystemsCache: vi.fn(), setActiveSapSystem: vi.fn(),
  };
});

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

async function testConnection(status: number, body = '', headers: Record<string, string> = {}) {
  mocks.call.mockResolvedValue({ status, headers, body });
  render(<SapSystemsTab />);
  await waitFor(() => expect(screen.getByDisplayValue('https://sap.example.test')).toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Test connection' }));
  await waitFor(() => expect(mocks.call).toHaveBeenCalledOnce());
  await waitFor(() => expect(screen.getByRole('button', { name: 'Test connection' })).toBeEnabled());
}

describe('SAP Systems connection test', () => {
  it('uses a read-only ping with the client, without saving settings', async () => {
    await testConnection(200);
    expect(mocks.call).toHaveBeenCalledWith(expect.objectContaining({ endpointPath: '/sap/bc/ping', method: 'GET', sapClient: '300' }));
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.success).toHaveBeenCalledOnce();
  });
  it('does not treat a 401 as a successful connection', async () => {
    await testConnection(401);
    expect(mocks.error).toHaveBeenCalledOnce();
    expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining('does not identify whether middleware or SAP rejected it'));
    expect(mocks.success).not.toHaveBeenCalled();
  });
  it.each(['{"error":"Invalid or missing x-proxy-secret"}', 'Invalid or missing x-proxy-secret'])('identifies middleware authentication without claiming SAP was reached: %s', async (body) => {
    await testConnection(401, body);
    expect(mocks.error).toHaveBeenCalledWith('Middleware authentication failed: Proxy Secret mismatch. Check Middleware Configuration. SAP login was not tested.');
    expect(mocks.success).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('identifies an SAP authentication challenge', async () => {
    await testConnection(401, '', { 'WWW-Authenticate': 'Basic realm="SAP NetWeaver Application Server"' });
    expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining('SAP rejected authentication'));
  });
  it('identifies an SAP logon error page', async () => {
    await testConnection(401, '<html><title>SAP NetWeaver</title><body>Logon failed</body></html>');
    expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining('SAP rejected authentication'));
  });
  it('handles malformed JSON without claiming SAP was reached or displaying raw content', async () => {
    await testConnection(401, '{private-response');
    expect(mocks.error).toHaveBeenCalledWith(expect.stringContaining('does not identify whether middleware or SAP rejected it'));
    expect(mocks.error.mock.calls[0][0]).not.toContain('private-response');
  });
  it.each([403, 404])('warns without claiming verified login on HTTP %i', async (status) => {
    await testConnection(status);
    expect(mocks.warning).toHaveBeenCalledOnce();
    expect(mocks.success).not.toHaveBeenCalled();
  });
  it.each([500, 504])('shows a failure on HTTP %i', async (status) => {
    await testConnection(status);
    expect(mocks.error).toHaveBeenCalledOnce();
    expect(mocks.success).not.toHaveBeenCalled();
  });
});