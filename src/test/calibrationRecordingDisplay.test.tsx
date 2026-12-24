import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { buildRecordingDisplayList, fetchRecordingDisplayCharacteristics, fetchRecordingDisplayLots, parseRecordingDisplayCharacteristics, RECORDING_DISPLAY_CONFIG, RECORDING_DISPLAY_ENDPOINT, selectRecordingDisplayConfig } from '@/lib/sapCalibrationRecordingDisplay';
import CalibrationResultsRecordingDisplay from '@/pages/CalibrationResultsRecordingDisplay';
import type { SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, connected: true, message: '', plants: [{ code: '3750', name: 'Plant 3750' }] }) }));

const sap = vi.hoisted(() => ({ call: vi.fn(), configs: [] as SapApiConfig[], system: 'QAS', hydrate: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: sap.hydrate, fetchMiddlewareSettings: sap.hydrate,
  getActiveSapSystem: () => sap.system, loadSapConfigs: () => sap.configs }));
const lot = { WERKS: '3750', PRUEFLOS: 140000000026, LOT_CREATED: '2026-12-16', AUFNR: '240000000034', ORDER_DESC: 'Calibration pressure transmitter', EQUNR: '100000136', EQKTX: 'Pressure transmitter', STATUS: 'UD ICCO' };
const response = { INSPLOT: '140000000026', CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure_4MA', SPECIFICATIONS: '3.96 .. 4.04', INSPECT: 2, INSPECTED: 2,
  UNITS: [{ INSP_UNIT_NO: 'UP', ORIGINAL_VALUE: 0, VALUATION: 'A' }, { INSP_UNIT_NO: 'DOWN', MEASURED_VALUE: '4.02', VALUATION: 'R' }] }], RESVAL: [{ ORIGINAL_VALUE: '999' }] };
beforeEach(() => { sap.call.mockReset(); sap.configs = []; sap.system = 'QAS'; });
afterEach(cleanup);
describe('view-only Results Recording Display contract', () => {
  it('sends all four filters with valid ISO or DD-MM-YYYY dates', () => {
    expect(buildRecordingDisplayList({ plant: ' 3750 ', fromDate: '01-12-2026', toDate: '2026-12-18', inspectionType: '14' })).toEqual({ LIST: { PLANT: '3750', FROM_DATE: '2026-12-01', TO_DATE: '2026-12-18', INSPECTION_TYPE: '14' } });
    expect(() => buildRecordingDisplayList({ plant: '', fromDate: '', toDate: '', inspectionType: '14' })).toThrow('Plant is required');
  });
  it('reads only nested units, retaining zero and ignoring duplicate RESVAL', () => {
    const result = parseRecordingDisplayCharacteristics(response, '140000000026');
    expect(result.characteristics[0]).toMatchObject({ number: '10', inspect: '2', inspected: '2', values: [{ number: '', unit: 'UP', measuredValue: '0', valuation: 'A' }, { number: '', unit: 'DOWN', measuredValue: '4.02', valuation: 'R' }] });
    expect(() => parseRecordingDisplayCharacteristics(response, '140000000025')).toThrow('different inspection lot');
  });
  it('retains distinct SAP unit numbers, direction, description, originals and limits without inventing missing data', () => {
    const reply = { INSPLOT: '140000000026', CHAR: [{ CHARNO: '10', LOWER_LIMIT: '3.96', UPPER_LIMIT: '4.04', UNITS: [
      { NO: 1, INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards', ORIGINAL_VALUE: '4.020', VALUATION: 'A' },
      { NO: 2, INSP_UNIT_NO: 'DOWN', INSP_DESCRIPTION: 'Downwards', MEASURED_VALUE: '3.98765', ORIGINAL_VALUE: '', VALUATION: 'R', UPPER_LIMIT: '4.00' },
    ] }] };
    expect(parseRecordingDisplayCharacteristics(reply, reply.INSPLOT).characteristics[0].values).toEqual([
      { number: '1', unit: 'UP', description: 'Upwards', originalValue: '4.020', measuredValue: '4.020', valuation: 'A', lowerLimit: '3.96', upperLimit: '4.04' },
      { number: '2', unit: 'DOWN', description: 'Downwards', originalValue: '', measuredValue: '3.98765', valuation: 'R', lowerLimit: '3.96', upperLimit: '4.00' },
    ]);
    const absent = parseRecordingDisplayCharacteristics(response, reply.INSPLOT).characteristics[0].values[0];
    expect(absent).toMatchObject({ number: '', description: '' });
    expect(absent.lowerLimit).toBeUndefined();
  });
  it('selects only the display endpoint and current environment', () => {
    const qas = { ...RECORDING_DISPLAY_CONFIG, id: 'qas', system: 'QAS' };
    expect(selectRecordingDisplayConfig([{ ...qas, id: 'dev', system: 'DEV' }, qas], 'QAS')).toBe(qas);
    expect(() => selectRecordingDisplayConfig([{ ...qas, system: 'DEV' }], 'QAS')).toThrow('No active');
    expect(() => selectRecordingDisplayConfig([qas, { ...qas, id: 'duplicate' }], 'QAS')).toThrow('Multiple active');
  });
  it('calls the new POST endpoint with LIST and GET only, never operation or write keys', async () => {
    sap.call.mockResolvedValueOnce({ status: 200, body: JSON.stringify([lot]) }).mockResolvedValueOnce({ status: 200, body: JSON.stringify(response) });
    const list = await fetchRecordingDisplayLots({ plant: '3750', fromDate: '', toDate: '', inspectionType: '14' });
    await fetchRecordingDisplayCharacteristics(list.lots[0].inspectionLot);
    expect(sap.call.mock.calls.map(call => call[1])).toEqual([{ LIST: { PLANT: '3750', FROM_DATE: '', TO_DATE: '', INSPECTION_TYPE: '14' } }, { GET: { INSPLOT: '140000000026' } }]);
    for (const [config] of sap.call.mock.calls) expect(config).toMatchObject({ method: 'POST', endpointPath: RECORDING_DISPLAY_ENDPOINT });
  });
  it('treats status 101 as no data and surfaces other SAP errors', async () => {
    sap.call.mockResolvedValue({ status: 200, body: JSON.stringify({ STATUS_CODE: 101, INFO: 'Data is not available' }) });
    expect(await fetchRecordingDisplayLots({ plant: '3750', fromDate: '', toDate: '', inspectionType: '14' })).toEqual({ lots: [], info: 'Data is not available' });
    expect(await fetchRecordingDisplayCharacteristics('140000000026')).toEqual({ characteristics: [], info: 'Data is not available' });
    sap.call.mockResolvedValue({ status: 200, body: JSON.stringify({ STATUS_CODE: 400, INFO: 'Display mode is view only' }) });
    await expect(fetchRecordingDisplayCharacteristics('140000000026')).rejects.toThrow('Display mode is view only');
  });
  it('shows editable filters, lot View and collapsed read-only Split without write controls', async () => {
    sap.call.mockImplementation(async (_config, payload) => ({ status: 200, body: JSON.stringify(payload.LIST ? [lot] : response) }));
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><CalibrationResultsRecordingDisplay /></MemoryRouter></QueryClientProvider>);
    fireEvent.change(screen.getByLabelText('Plant'), { target: { value: '3750' } });
    fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
    fireEvent.click(await screen.findByRole('button', { name: /^View$/ }));
    const split = await screen.findByRole('button', { name: /^Split$/ });
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
    fireEvent.click(split);
    const units = await screen.findByRole('table', { name: 'Split values 10' });
    expect(within(units).getAllByText('0')).toHaveLength(2);
    expect(within(units).getByText('4.02')).toBeInTheDocument();
    expect(within(units).queryByRole('textbox')).toBeNull();
    for (const name of ['Save', 'Submit', 'Change Mode']) expect(screen.queryByRole('button', { name })).toBeNull();
    expect(screen.queryByText(/field mapping was not supplied/)).toBeNull();
    expect(sap.call).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: /^Close$/ }));
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(sap.call).toHaveBeenCalledTimes(2);
    fireEvent.change(screen.getByLabelText('Plant'), { target: { value: '4000' } });
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
  });
});