import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ call: vi.fn(), popup: vi.fn() }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: mocks.call, fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}), getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [] }));
vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, plants: [] }) }));
vi.mock('sweetalert2', () => ({ default: { fire: mocks.popup } }));
import { CalibrationRecordingWorkspace } from '@/components/calibration/CalibrationRecordingWorkspace';
import { parseCharacteristics } from '@/lib/sapCalibrationRecording';
const lot = '140000000024';
const unit = { NO: '1', MEASURED_VALUE: '3.96', ORIGINAL_VALUE: '3.96', VALUATION: 'A', INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards' };
const results = { INSPLOT: lot, INSPOPER: '0010', CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure_4 MA', SPECIFICATIONS: '3.96 .. 4.04 mA', INSPECT: '2', UNITS: [unit] }] };
beforeEach(() => { mocks.call.mockReset(); mocks.popup.mockReset(); mocks.popup.mockResolvedValue({}); });
afterEach(cleanup);
async function open(decision = false) {
  render(<MemoryRouter><CalibrationRecordingWorkspace decision={decision} /></MemoryRouter>);
  fireEvent.change(within(screen.getByRole('region', { name: 'Inspection lot filters' })).getByLabelText('Plant'), { target: { value: '3750' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: lot }));
}
it('Save reloads the exact lot and replaces cached split originals with recorded SAP values', async () => {
  mocks.call.mockImplementation(async (_config, body) => ({ status: 200, body: body.LIST ? [{ INSPLOT: lot, WERKS: '3750' }] : body.GET ? (mocks.call.mock.calls.some(([, b]) => b.RESVAL) ? results : { ...results, CHAR: results.CHAR.map(c => ({ ...c, UNITS: [] })) }) : body.SPLIT ? { INSPLOT: lot, CHARNO: '10', LOWER_LIMIT: '3.96', UPPER_LIMIT: '4.04', UNITS: [{ ...unit, MEASURED_VALUE: '', ORIGINAL_VALUE: '', VALUATION: '' }] } : { STATUS_CODE: 200, INFO: 'Recorded' } }));
  await open();
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  fireEvent.change(await screen.findByLabelText('Measured Value 10 1'), { target: { value: '3.96' } });
  expect(screen.getByRole('img', { name: 'Within tolerance' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(mocks.popup).toHaveBeenCalledWith({ icon: 'success', text: 'Recorded' }));
  expect(screen.getByText('3.96')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Within tolerance' })).toBeInTheDocument();
  expect(mocks.call.mock.calls.filter(([, b]) => b.GET).map(([, b]) => b)).toEqual([{ GET: { INSPLOT: lot } }, { GET: { INSPLOT: lot } }]);
  expect(mocks.call.mock.calls.filter(([, b]) => b.RESVAL)).toHaveLength(1);
});
it('UD View shows recorded A/R symbols without overwriting values with a SPLIT request', async () => {
  mocks.call.mockImplementation(async (_config, body) => ({ status: 200, body: body.LIST ? [{ INSPLOT: lot, WERKS: '3750' }] : body.DETAIL ? { INSPLOT: lot, UD_CODES: [] } : { ...results, CHAR: [{ ...results.CHAR[0], UNITS: [unit, { ...unit, NO: '2', MEASURED_VALUE: '4.05', ORIGINAL_VALUE: '4.05', VALUATION: 'R' }] }] } }));
  await open(true);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Result Recording View' })).not.toBeDisabled());
  fireEvent.click(screen.getByRole('button', { name: 'Result Recording View' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  expect(await screen.findByLabelText('Measured Value 10 1')).toHaveValue('3.96');
  expect(screen.getByLabelText('Measured Value 10 2')).toHaveValue('4.05');
  expect(screen.getByRole('img', { name: 'Within tolerance' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Outside tolerance' })).toBeInTheDocument();
  expect(mocks.call.mock.calls.some(([, b]) => b.SPLIT)).toBe(false);
});
it.each([['200', 'success', 'UD A updated successfully'], ['006', 'error', 'Usage decision is already made for this lot']])('UD Save NUMBER %s displays SAP MSG', async (number, icon, msg) => {
  mocks.call.mockImplementation(async (_config, body) => ({ status: 200, body: body.LIST ? [{ INSPLOT: lot, WERKS: '3750' }] : body.DETAIL ? { INSPLOT: lot, COMPLETION_DATE: '2026-12-15', UD_CODES: [{ CODE: 'A', DESCRIPTION: 'Can be used', VALUATION: 'A' }] } : { NUMBER: number, MSG: msg } }));
  await open(true);
  await waitFor(() => expect(screen.getByLabelText('UD Code')).not.toBeDisabled());
  fireEvent.change(screen.getByLabelText('UD Code'), { target: { value: 'A' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(mocks.popup).toHaveBeenCalledWith({ icon, text: msg }));
});

it('edited saved measurements use tolerance without mutating saved valuation', async () => {
  mocks.call.mockImplementation(async (_config, body) => ({ status: 200, body: body.LIST ? [{ INSPLOT: lot, WERKS: '3750' }] : body.GET ? results : { INSPLOT: lot, CHARNO: '10', LOWER_LIMIT: '3.96', UPPER_LIMIT: '4.04', UNITS: [unit] } }));
  await open();
  fireEvent.click(await screen.findByRole('button', { name: 'Split' }));
  const input = await screen.findByLabelText('Measured Value 10 1');
  expect(screen.getByRole('img', { name: 'Within tolerance' })).toBeInTheDocument();
  fireEvent.change(input, { target: { value: '4.05' } });
  expect(screen.getByRole('img', { name: 'Outside tolerance' })).toBeInTheDocument();
  expect(unit.VALUATION).toBe('A');
  fireEvent.change(input, { target: { value: '4.04' } });
  expect(screen.getByRole('img', { name: 'Within tolerance' })).toBeInTheDocument();
});

it.each(['0', '1', '2'])('maps saved INSPECTED %s independently of planned INSPECT', inspected => {
  const [characteristic] = parseCharacteristics({ INSPLOT: '140000000023', CHAR: [{ CHARNO: '10', INSPECT: '2', INSPECTED: inspected }] });
  expect(characteristic.inspect).toBe('2');
  expect(characteristic.inspected).toBe(inspected);
});

it('leaves Inspected blank when older SAP replies omit it', () => {
  expect(parseCharacteristics(results)[0].inspected).toBe('');
});

it('reloads SAP Inspected after each Save without sending the count in writes', async () => {
  let saves = 0;
  mocks.call.mockImplementation(async (_config, body) => {
    if (body.RESVAL) { saves++; return { status: 200, body: { STATUS_CODE: 200, INFO: 'Recorded' } }; }
    return { status: 200, body: body.LIST ? [{ INSPLOT: lot, WERKS: '3750' }] : { ...results, CHAR: results.CHAR.map(c => ({ ...c, INSPECTED: String(saves) })) } };
  });
  await open();
  const savedCount = () => within(screen.getByRole('row', { name: /Pressure_4 MA/ })).getAllByRole('cell')[4];
  await waitFor(() => expect(savedCount()).toHaveTextContent(/^0$/));
  for (const count of [1, 2]) {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(savedCount()).toHaveTextContent(new RegExp(`^${count}$`)));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).not.toBeDisabled());
  }
  expect(mocks.call.mock.calls.filter(([, body]) => body.GET).map(([, body]) => body)).toEqual(Array.from({ length: 3 }, () => ({ GET: { INSPLOT: lot } })));
  const writes = mocks.call.mock.calls.filter(([, body]) => body.RESVAL).map(([, body]) => body);
  expect(writes).toHaveLength(2);
  for (const body of writes) expect(Object.keys(body).sort()).toEqual(['INSPLOT', 'INSPOPER', 'RESVAL']);
});
