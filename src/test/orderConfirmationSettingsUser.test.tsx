import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
const fixtures = vi.hoisted(() => ({ configs: [{ id: 'single', name: 'Create Order Confirmation', method: 'POST', status: 'Active', endpointPath: '/dam/iw41/confirmation', bodyTemplate: '{"AUFNRD":"","ZUSER_ID":"OLD"}', fields: [], headers: [], queryParams: [], authType: 'None', baseUrl: 'https://sap.invalid' }], send: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/sapConfig', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapConfig')>(),
  fetchSapConfigs: vi.fn(async () => fixtures.configs), fetchSapSystems: vi.fn(async () => []), fetchMiddlewareSettings: vi.fn(async () => ({})), bulkInsertSapConfigs: vi.fn(async () => undefined), callSapViaProxy: fixtures.send,
}));
import Settings from '@/pages/SapIntegration';
beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); fixtures.send.mockResolvedValue({ status: 200, headers: {}, body: '[{"STATUS":"FALSE","MSGTXT":"Controlled rejection"}]' }); });
afterEach(cleanup);
it('Create Order Confirmation sends the current user without Work Order fields, then blocks after logout', async () => {
  localStorage.setItem('sap_session', JSON.stringify({ user: 'CURRENT_USER' }));
  render(<MemoryRouter><Settings /></MemoryRouter>);
  const heading = await screen.findByRole('heading', { name: 'Create Order Confirmation' });
  fireEvent.click(within(heading.parentElement!.parentElement!.parentElement!).getByRole('button', { name: 'Test' }));
  fireEvent.change(screen.getByPlaceholderText('Paste your JSON request body here...'), { target: { value: '{"AUFNRD":"7001","VORNR":"0030","ACT_WORK":"2.5","ZUSER_ID":"STALE"}' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send Request' }));
  await waitFor(() => expect(fixtures.send).toHaveBeenCalledTimes(1));
  const body = fixtures.send.mock.calls[0][1];
  expect(body).toMatchObject({ AUFNRD: '7001', VORNR: '0030', ACT_WORK: 2.5, ZUSER_ID: 'CURRENT_USER' });
  expect(body).not.toHaveProperty('OPERATIONS');
  expect(body).not.toHaveProperty('AUART');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Send Request' })).toBeEnabled());
  localStorage.removeItem('sap_session');
  fireEvent.click(screen.getByRole('button', { name: 'Send Request' }));
  await waitFor(() => expect((screen.getByPlaceholderText('Response will appear here…') as HTMLTextAreaElement).value).toContain('Sign in with your SAP account before creating an Order Confirmation.'));
  expect(fixtures.send).toHaveBeenCalledTimes(1);
});

it('Mass Fetch Settings uses typed fields and current user without invoking single Create', async () => {
  const previous = fixtures.configs;
  fixtures.configs = [{ ...previous[0], name: 'Mass Fetch In Order Confirmation', bodyTemplate: '{"ACTION":"MASS_FETCH","ORDER":"","ZUSER_ID":"OLD"}' }];
  try {
    localStorage.setItem('sap_session', '{"user":"MASS_USER"}');
    fixtures.send.mockResolvedValue({ status: 200, headers: {}, body: JSON.stringify([{ ORDER: '7003', OPERATION: '0010' }, { ORDER: '7003', OPERATION: '0020' }]) });
    render(<MemoryRouter><Settings /></MemoryRouter>);
    const heading = await screen.findByRole('heading', { name: 'Mass Fetch In Order Confirmation' });
    fireEvent.click(within(heading.parentElement!.parentElement!.parentElement!).getByRole('button', { name: 'Test' }));
    fireEvent.change(screen.getByPlaceholderText('Paste your JSON request body here...'), { target: { value: '{"ACTION":"MASS_FETCH","ORDER":"7003","EXTRA":"keep","ZUSER_ID":"STALE"}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Request' }));
    await waitFor(() => expect(fixtures.send).toHaveBeenCalledTimes(1));
    expect(fixtures.send.mock.calls[0][1]).toEqual({ ACTION: 'MASS_FETCH', ORDER: '7003', EXTRA: 'keep', ZUSER_ID: 'MASS_USER' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send Request' })).toBeEnabled());
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Order 7003 details fetched successfully'));
    expect(toast.success).not.toHaveBeenCalledWith(expect.stringContaining('[object Object]'));
    localStorage.removeItem('sap_session');
    fireEvent.click(screen.getByRole('button', { name: 'Send Request' }));
    await waitFor(() => expect((screen.getByPlaceholderText('Response will appear here…') as HTMLTextAreaElement).value).toContain('Sign in with your SAP account before fetching Order Confirmations.'));
    expect(fixtures.send).toHaveBeenCalledTimes(1);
  } finally { fixtures.configs = previous; }
});
