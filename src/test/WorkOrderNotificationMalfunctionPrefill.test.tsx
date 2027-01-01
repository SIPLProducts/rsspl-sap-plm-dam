import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';
import { workOrderPrefillFromNotification } from '@/lib/notificationToWorkOrder';
import { fetchSapConfigs } from '@/lib/sapConfig';
const payload = { KTEXT: '', QMNUM: '', STRMLFNDATE: '', ENDMLFNDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '', MSAUS: '', DOWNTIME: '', MAUEH: '' };
const config = { id: 'prefill', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(payload), fields: Object.keys(payload).map(sapParameter => ({ sapParameter, uiFieldName: sapParameter === 'MAUEH' ? 'Unit' : sapParameter })) };
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn(), fetchSapSystems: vi.fn(async () => []), fetchMiddlewareSettings: vi.fn(async () => null) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn(async () => null) }));
afterEach(cleanup);
const source = { Breakdown: 'X', Strmlfndate: '2026-12-31', Endmlfndate: '2027-01-01', Strmlfntime: '14:08:27', Endmlfntime: '15:09:28', Downtime: 0, Unit: 'H' };
function open(SapResponse: Record<string, unknown> = source) {
  const prefill = workOrderPrefillFromNotification({ NotificationNumber: '1', SapResponse });
  render(<TooltipProvider><MemoryRouter initialEntries={[{ pathname: '/work-orders/create', state: { fromNotification: prefill } }]}><Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /></Routes></MemoryRouter></TooltipProvider>);
}
it('shows all seven values in existing controls after configuration loads and retains manual edits', async () => {
  vi.mocked(fetchSapConfigs).mockResolvedValue([config] as never);
  open();
  const card = await screen.findByRole('region', { name: 'Malfnctn data' });
  await waitFor(() => expect(within(card).getByLabelText('Breakdown dur.')).toHaveValue(0));
  expect(within(card).getByLabelText('Malf.Start')).toHaveValue('2026-12-31');
  expect(within(card).getByLabelText('MalfEnd')).toHaveValue('2027-01-01');
  expect(within(card).getByDisplayValue('14:08:27')).toBeInTheDocument();
  expect(within(card).getByDisplayValue('15:09:28')).toBeInTheDocument();
  expect(within(card).getByLabelText('Breakdown')).toBeChecked();
  expect(within(card).getByLabelText('Unit')).toHaveValue('H');
  fireEvent.change(within(card).getByLabelText('Breakdown dur.'), { target: { value: '9' } });
  fireEvent.change(within(card).getByLabelText('Unit'), { target: { value: 'MIN' } });
  expect(within(card).getByLabelText('Breakdown dur.')).toHaveValue(9);
  expect(within(card).getByLabelText('Unit')).toHaveValue('MIN');
});
it('does not overwrite a user edit made before asynchronous settings hydration', async () => {
  let resolve!: (value: never) => void;
  vi.mocked(fetchSapConfigs).mockImplementation(() => new Promise(done => { resolve = done; }));
  open();
  const card = await screen.findByRole('region', { name: 'Malfnctn data' });
  expect(within(card).getByLabelText('Breakdown dur.')).toHaveValue(0);
  fireEvent.change(within(card).getByLabelText('Breakdown dur.'), { target: { value: '7' } });
  resolve([config] as never);
  await screen.findByLabelText('Order Short Text / Description');
  await waitFor(() => expect(within(card).getByLabelText('Malf.Start')).toHaveValue('2026-12-31'));
  expect(within(card).getByLabelText('Breakdown dur.')).toHaveValue(7);
});
it('keeps false Breakdown, zero duration and SAP empty dates in the existing controls', async () => {
  vi.mocked(fetchSapConfigs).mockResolvedValue([config] as never);
  open({ notification: { ...source, Breakdown: false, Strmlfndate: '0000-00-00', Endmlfndate: null } });
  await screen.findByLabelText('Order Short Text / Description');
  const card = screen.getByRole('region', { name: 'Malfnctn data' });
  expect(within(card).getByLabelText('Breakdown')).not.toBeChecked();
  expect(within(card).getByLabelText('Breakdown dur.')).toHaveValue(0);
  expect(within(card).getByLabelText('Malf.Start')).toHaveValue('');
  expect(within(card).getByLabelText('MalfEnd')).toHaveValue('');
});
