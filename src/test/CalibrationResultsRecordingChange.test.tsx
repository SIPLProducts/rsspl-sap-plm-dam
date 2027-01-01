import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CalibrationResultsRecordingChange from '@/pages/CalibrationResultsRecordingChange';
import { CalibrationChangeCharacteristics } from '@/components/calibration/CalibrationChangeCharacteristics';
import { parseRecordingChangeDetail, RECORDING_CHANGE_ENDPOINT } from '@/lib/sapCalibrationRecordingChange';
import Swal from 'sweetalert2';
vi.mock('sweetalert2', () => ({ default: { fire: vi.fn().mockResolvedValue({}) } }));

const sap = vi.hoisted(() => ({ call: vi.fn(), hydrate: vi.fn().mockResolvedValue([]), system: 'QAS' }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: sap.hydrate, fetchMiddlewareSettings: sap.hydrate, getActiveSapSystem: () => sap.system, loadSapConfigs: () => [] }));
vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, connected: true, message: '', plants: [] }) }));
const detail = (lot = '42') => ({ INSPLOT: lot, EDITABLE: 'X', INSPOPER: '0010', CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure', INSPECT: '1', INSPECTED: '1', UNITS: [{ NO: '01', ORIGINAL_VALUE: '4.012345', VALUATION: 'A', INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards' }] }] });
const lot = (id: string) => ({ WERKS: '3750', PRUEFLOS: id, AUFNR: id, EQKTX: 'Instrument' });
beforeEach(() => { sap.call.mockReset(); vi.mocked(Swal.fire).mockClear(); sap.system = 'QAS'; });
afterEach(cleanup);
function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><CalibrationResultsRecordingChange /></MemoryRouter></QueryClientProvider>);
}
it('edits only measured values, including explicit blanks, without mutating loaded metadata or precision', () => {
  const rows = parseRecordingChangeDetail(detail(), '42').characteristics;
  const baseline = structuredClone(rows);
  render(<CalibrationChangeCharacteristics rows={rows} editable />);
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
  expect(sap.call.mock.calls[0][0].endpointPath).toBe(RECORDING_CHANGE_ENDPOINT);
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
  expect(screen.getByRole('button', { name: /^Save$/ })).toBeDisabled();
  expect(screen.queryByRole('button', { name: /^Submit$/ })).toBeNull();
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
  [detail('43'), 'SAP did not return the selected inspection lot.'],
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

it.each([
  [true, false, false], [true, true, true], [false, false, true], [false, true, true],
])('respects EDITABLE=%s and LOCKED=%s for temporary edits', (editable, locked, readOnly) => {
  const rows = parseRecordingChangeDetail(detail(), '42').characteristics;
  rows[0].locked = locked;
  render(<CalibrationChangeCharacteristics rows={rows} editable={editable} />);
  fireEvent.click(screen.getByRole('button', { name: 'Split' }));
  const input = screen.getByRole('textbox', { name: 'Measured Value 10 01' });
  expect(input).toHaveProperty('readOnly', readOnly);
  fireEvent.change(input, { target: { value: '99' } });
  expect(input).toHaveValue(readOnly ? '4.012345' : '99');
});
it('announces one success per requested fetch, not for filtering or View', async () => {
  sap.call.mockResolvedValue({ status: 200, body: { ...detail(), ACTIVITY: 'Calibration', AUFTEXT: 'Saved order', SUBMITTED: 'X', LOT_CREATED: '2026-12-24' } });
  mount();
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByText('Saved order');
  expect(screen.getByText('24-12-2026')).toBeInTheDocument();
  expect(screen.getByText('Submitted')).toBeInTheDocument();
  await waitFor(() => expect(Swal.fire).toHaveBeenCalledTimes(1));
  expect(Swal.fire).toHaveBeenLastCalledWith({ icon: 'success', text: 'Inspection lot details loaded.' });
  fireEvent.change(screen.getByLabelText('Filter Order'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'View' }));
  expect(Swal.fire).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await waitFor(() => expect(Swal.fire).toHaveBeenCalledTimes(2));
  expect(sap.call).toHaveBeenCalledTimes(2);
});
it('shows SAP INFO failure once and clears the old lot and drafts', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: detail() }).mockResolvedValueOnce({ status: 200, body: { STATUS_CODE: 101, INFO: 'Usage decision prevents fetching' } });
  mount();
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByRole('button', { name: 'View' });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByText('Usage decision prevents fetching');
  expect(screen.queryByRole('button', { name: 'View' })).toBeNull();
  expect(Swal.fire).toHaveBeenLastCalledWith({ icon: 'error', text: 'Usage decision prevents fetching' });
  expect(Swal.fire).toHaveBeenCalledTimes(2);
});
it('suppresses late environment responses and their messages', async () => {
  let complete: (v: unknown) => void;
  sap.call.mockImplementation(() => new Promise(resolve => { complete = resolve; }));
  const view = mount();
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await waitFor(() => expect(sap.call).toHaveBeenCalledTimes(1));
  sap.system = 'PRD';
  complete!({ status: 200, body: detail() });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'View' })).toBeNull());
  expect(Swal.fire).not.toHaveBeenCalled();
  view.unmount();
});

async function editForSave() {
  fireEvent.change(screen.getByLabelText('Inspection Lot'), { target: { value: '42' } });
  fireEvent.click(screen.getByRole('button', { name: /^Get\ Details$/ }));
  await screen.findByRole('button', { name: /^View$/ });
  fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
  fireEvent.change(screen.getByRole('textbox', { name: /^Measured\ Value\ 10\ 01$/ }), { target: { value: '4.02' } });
  await waitFor(() => expect(screen.getByRole('button', { name: /^Save$/ })).toBeEnabled());
}
it('saves current edits once, blocks competing actions and refreshes without a second success popup', async () => {
  let complete: (v: unknown) => void;
  sap.call.mockImplementation((_config, body) => body.GET ? Promise.resolve({ status: 200, body: detail() }) : new Promise(resolve => { complete = resolve; }));
  mount(); await editForSave();
  fireEvent.click(screen.getByRole('button', { name: /^Close$/ }));
  fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
  expect(screen.getByRole('textbox', { name: /^Measured\ Value\ 10\ 01$/ })).toHaveValue('4.02');
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(sap.call).toHaveBeenCalledTimes(2));
  expect(screen.getByLabelText('Inspection Lot')).toBeDisabled();
  expect(screen.getByRole('button', { name: /^Get\ Details$/ })).toBeDisabled();
  expect(screen.getByRole('button', { name: /^Saving…$/ })).toBeDisabled();
  expect(sap.call.mock.calls[1][1]).toEqual({ INSPLOT: '42', INSPOPER: '0010', RESVAL: [{ INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.02', RES_VALUE: '4.02' }] });
  complete!({ status: 200, body: { STATUS_CODE: 200, INFO: 'Results recording is successful', RESPONSE: { PRUEFLOS: 0 } } });
  await waitFor(() => expect(Swal.fire).toHaveBeenLastCalledWith({ icon: 'success', text: 'Results recording is successful' }));
  expect(sap.call).toHaveBeenCalledTimes(3); expect(Swal.fire).toHaveBeenCalledTimes(2);
  await waitFor(() => expect(screen.getByRole('button', { name: /^Save$/ })).toBeDisabled());
  expect(screen.getByRole('button', { name: /^42$/ })).toBeInTheDocument();
});
it.each(['business', 'lost reply'])('retains drafts on %s without retrying Save', async kind => {
  sap.call.mockResolvedValueOnce({ status: 200, body: detail() });
  if (kind === 'business') sap.call.mockResolvedValueOnce({ status: 200, body: { STATUS_CODE: 101, INFO: 'SAP Save refused' } });
  else sap.call.mockRejectedValueOnce(new Error('Reply lost'));
  mount(); await editForSave();
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(Swal.fire).toHaveBeenLastCalledWith({ icon: 'error', text: kind === 'business' ? 'SAP Save refused' : 'Reply lost' }));
  expect(sap.call).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('textbox', { name: /^Measured\ Value\ 10\ 01$/ })).toHaveValue('4.02');
});
it('reports confirmed Save separately from failed refresh and preserves drafts', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: detail() }).mockResolvedValueOnce({ status: 200, body: { STATUS_CODE: 200, INFO: 'SAP saved' } }).mockResolvedValueOnce({ status: 200, body: { STATUS_CODE: 101, INFO: 'Read unavailable' } });
  mount(); await editForSave();
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await screen.findByText(/Save was confirmed, but/);
  expect(Swal.fire).toHaveBeenLastCalledWith({ icon: 'success', text: 'SAP saved' });
  expect(Swal.fire).toHaveBeenCalledTimes(2); expect(sap.call).toHaveBeenCalledTimes(3);
  expect(screen.getByRole('textbox', { name: /^Measured\ Value\ 10\ 01$/ })).toHaveValue('4.02');
  expect(screen.getByRole('button', { name: /^Save$/ })).toBeDisabled();
});
it('suppresses late Save callbacks when the screen unmounts', async () => {
  let complete: (v: unknown) => void;
  sap.call.mockResolvedValueOnce({ status: 200, body: detail() }).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
  const view = mount(); await editForSave();
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(sap.call).toHaveBeenCalledTimes(2));
  view.unmount(); complete!({ status: 200, body: { STATUS_CODE: 200, INFO: 'Saved after leaving' } });
  await waitFor(() => expect(sap.call).toHaveBeenCalledTimes(2));
  expect(Swal.fire).toHaveBeenCalledTimes(1);
});
it('suppresses late Save messages and refresh when the SAP environment changes', async () => {
  let complete: (v: unknown) => void;
  sap.call.mockResolvedValueOnce({ status: 200, body: detail() }).mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
  mount(); await editForSave();
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(sap.call).toHaveBeenCalledTimes(2));
  sap.system = 'PRD'; complete!({ status: 200, body: { STATUS_CODE: 200, INFO: 'Saved on previous environment' } });
  await waitFor(() => expect(screen.getByRole('button', { name: /^Save$/ })).toBeDisabled());
  expect(sap.call).toHaveBeenCalledTimes(2); expect(Swal.fire).toHaveBeenCalledTimes(1);
});
it('shows blank-edit validation with Swal without sending Save', async () => {
  sap.call.mockResolvedValue({ status: 200, body: detail() });
  mount(); await editForSave();
  fireEvent.change(screen.getByRole('textbox', { name: /^Measured Value 10 01$/ }), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));
  await waitFor(() => expect(Swal.fire).toHaveBeenLastCalledWith({ icon: 'error', text: 'Changed Measured Values cannot be blank.' }));
  expect(sap.call).toHaveBeenCalledTimes(1);
});
