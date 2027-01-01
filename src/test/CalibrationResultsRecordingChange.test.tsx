import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CalibrationResultsRecordingChange from '@/pages/CalibrationResultsRecordingChange';
import { CalibrationChangeCharacteristics } from '@/components/calibration/CalibrationChangeCharacteristics';
import { parseRecordingDisplayCharacteristics } from '@/lib/sapCalibrationRecordingDisplay';

const sap = vi.hoisted(() => ({ call: vi.fn(), hydrate: vi.fn().mockResolvedValue([]), system: 'QAS' }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: sap.hydrate, fetchMiddlewareSettings: sap.hydrate, getActiveSapSystem: () => sap.system, loadSapConfigs: () => [] }));
vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, connected: true, message: '', plants: [] }) }));
const detail = (lot = '42') => ({ INSPLOT: lot, CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure', INSPECT: '1', INSPECTED: '1', UNITS: [{ NO: '01', ORIGINAL_VALUE: '4.012345', VALUATION: 'A', INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards' }] }] });
const lot = (id: string) => ({ WERKS: '3750', PRUEFLOS: id, AUFNR: id, EQKTX: 'Instrument' });
beforeEach(() => { sap.call.mockReset(); sap.system = 'QAS'; });
afterEach(cleanup);
function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><CalibrationResultsRecordingChange /></MemoryRouter></QueryClientProvider>);
}
it('edits only measured values, including explicit blanks, without mutating loaded metadata or precision', () => {
  const rows = parseRecordingDisplayCharacteristics(detail(), '42').characteristics;
  const baseline = structuredClone(rows);
  render(<CalibrationChangeCharacteristics rows={rows} />);
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  const table = screen.getByRole('table', { name: 'Split values 10' });
  const input = within(table).getByRole('textbox', { name: 'Measured Value 10 01' });
  expect(input).toHaveValue('4.012345');
  expect(within(table).getAllByRole('textbox')).toHaveLength(1);
  fireEvent.change(input, { target: { value: '5.1234567' } });
  expect(input).toHaveValue('5.1234567');
  expect(within(table).getByText('4.012345')).toBeInTheDocument();
  expect(within(table).getByText('A Accepted (OK)')).toBeInTheDocument();
  expect(within(table).getByText('Upwards')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  expect(screen.getByRole('textbox')).toHaveValue('5.1234567');
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
  expect(screen.getByRole('textbox')).toHaveValue('');
  expect(rows).toEqual(baseline);
});
it('loads the entered lot through GET only and resets temporary edits on changes and reloads', async () => {
  sap.call.mockImplementation(async (_config, payload) => ({ status: 200, body: { ...detail(payload.GET.INSPLOT), WERKS: '3750', AUFNR: '100', EQKTX: 'Instrument' } }));
  mount();
  const input = screen.getByLabelText('Inspection Lot');
  fireEvent.change(input, { target: { value: ' 0042 ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect(await screen.findByRole('button', { name: '0042' })).toBeInTheDocument();
  expect(screen.getByText('Instrument')).toBeInTheDocument();
  expect(sap.call.mock.calls[0][1]).toEqual({ GET: { INSPLOT: '0042' } });
  fireEvent.click(screen.getByRole('button', { name: 'View' }));
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Measured Value 10 01' }), { target: { value: '8' } });
  fireEvent.change(input, { target: { value: '0043' } });
  expect(screen.queryByRole('textbox', { name: 'Measured Value 10 01' })).toBeNull();
  expect(screen.queryByRole('button', { name: '0042' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByRole('button', { name: '0043' });
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  expect(screen.getByRole('textbox', { name: 'Measured Value 10 01' })).toHaveValue('4.012345');
  fireEvent.change(screen.getByRole('textbox', { name: 'Measured Value 10 01' }), { target: { value: '9' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByRole('button', { name: '0043' });
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  expect(screen.getByRole('textbox', { name: 'Measured Value 10 01' })).toHaveValue('4.012345');
  for (const name of ['Save', 'Submit']) expect(screen.queryByRole('button', { name })).toBeNull();
  expect(sap.call.mock.calls.every(([, body]) => Object.keys(body).length === 1 && body.GET)).toBe(true);
});
it('requires Inspection Lot without a request and displays SAP errors without a successful row', async () => {
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect(screen.getByText('Inspection Lot is required.')).toBeInTheDocument();
  expect(sap.call).not.toHaveBeenCalled();
  sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: 400, INFO: 'SAP read refused' } });
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect(await screen.findByText('SAP read refused')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'View' })).toBeNull();
});
it.each([
  [detail('43'), 'SAP returned details for a different inspection lot.'],
  [{ CHAR: [] }, 'SAP did not return the selected inspection lot.'],
  [{ STATUS_CODE: 101, INFO: 'No results available' }, 'No results available'],
])('rejects wrong or missing identities and preserves unavailable results', async (body, message) => {
  sap.call.mockResolvedValue({ status: 200, body });
  mount();
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect((await screen.findAllByText(message)).length).toBeGreaterThan(0);
  expect(screen.queryByRole('button', { name: 'View' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Split' })).toBeNull();
});
it('ignores a late response after selecting a different lot', async () => {
  let complete: (value: unknown) => void;
  sap.call.mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
  sap.call.mockResolvedValue({ status: 200, body: detail('43') });
  mount();
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await waitFor(() => expect(sap.call).toHaveBeenCalledTimes(1));
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '43' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByRole('button', { name: '43' });
  complete!({ status: 200, body: detail('42') });
  await waitFor(() => expect(screen.queryByRole('button', { name: '42' })).toBeNull());
  expect(screen.getByRole('button', { name: '43' })).toBeInTheDocument();
});
