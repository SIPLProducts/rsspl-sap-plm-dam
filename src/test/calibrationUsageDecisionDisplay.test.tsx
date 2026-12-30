import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { buildUsageDisplayList, fetchUsageDisplayDetail, fetchUsageDisplayLots, missingUsageDisplayConfigs, parseUsageDisplayDetail, selectUsageDisplayConfig, USAGE_DISPLAY_CONFIG, USAGE_DISPLAY_ENDPOINT } from '@/lib/sapCalibrationUsageDecisionDisplay';
import CalibrationUsageDecisionDisplay from '@/pages/CalibrationUsageDecisionDisplay';
import type { SapApiConfig } from '@/lib/sapConfig';

vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, connected: true, message: '', plants: [{ code: '3750', name: 'Plant 3750' }] }) }));

const sap = vi.hoisted(() => ({ call: vi.fn(), configs: [] as SapApiConfig[], system: 'QAS', hydrate: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: sap.hydrate, fetchMiddlewareSettings: sap.hydrate,
  getActiveSapSystem: () => sap.system, loadSapConfigs: () => sap.configs }));
const lot = { WERKS: '3750', PRUEFLOS: 140000000026, STATUS: 'UD ICCO', AUFNR: '240000000034', EQUNR: '100000136', EQKTX: 'Pressure transmitter' };
const saved = { INSPLOT: '140000000026', WERKS: '3750', AUFNR: '240000000034', EQUNR: '100000136', EQKTX: 'Pressure transmitter', UD_DONE: 'X', UD_COMPLETED: 'Yes', UD_MADE_CODE: 'A', UD_MADE_DATE: '2026-12-16', COMPLETION_DATE: '2026-12-22', UD_MADE_VALUATION: 'A', UD_MADE_VALUATION_LABEL: 'A Accepted (OK)' };
const characteristics = { INSPLOT: '140000000026', CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure_4MA', SPECIFICATIONS: '3.96 .. 4.04', INSPECT: 2, INSPECTED: 2,
  UNITS: [{ INSP_UNIT_NO: 'UP', ORIGINAL_VALUE: 0, VALUATION: 'A' }, { INSP_UNIT_NO: 'DOWN', MEASURED_VALUE: '4.02', VALUATION: 'R' }] }] };
function open() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><CalibrationUsageDecisionDisplay /></MemoryRouter></QueryClientProvider>); }
async function selectLot() {
  fireEvent.change(screen.getByLabelText('Plant', { selector: '#display-plant' }), { target: { value: '3750' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  fireEvent.click(await screen.findByRole('button', { name: /^View$/ }));
}
beforeEach(() => { sap.call.mockReset(); sap.configs = []; sap.system = 'QAS'; });
afterEach(cleanup);
describe('Usage Decision Display', () => {
  it('sends the exact LIST fields with ISO dates and requires plant', () => {
    expect(buildUsageDisplayList({ plant: ' 3750 ', fromDate: '01-12-2026', toDate: '2026-12-18' })).toEqual({ LIST: { PLANT: '3750', FROM_DATE: '2026-12-01', TO_DATE: '2026-12-18' } });
    expect(() => buildUsageDisplayList({ plant: '', fromDate: '', toDate: '' })).toThrow('Plant is required');
  });
  it('maps saved values, not today’s completion date, including case-insensitive keys', () => {
    expect(parseUsageDisplayDetail(saved, saved.INSPLOT).detail).toMatchObject({ udCode: 'A', valuation: 'A Accepted (OK)', completed: 'Yes', completionDate: '2026-12-16' });
    const lower = Object.fromEntries(Object.entries(saved).map(([key, value]) => [key.toLowerCase(), value]));
    expect(parseUsageDisplayDetail({ DATA: lower }, saved.INSPLOT).detail).toEqual(parseUsageDisplayDetail(saved, saved.INSPLOT).detail);
  });
  it('never invents saved fields from defaults or valuation options', () => {
    expect(parseUsageDisplayDetail({ INSPLOT: saved.INSPLOT, COMPLETION_DATE: '2026-12-22', UD_DONE: 'X', UD_MADE_VALUATION: 'A', UD_CODES: [{ CODE: 'A' }], VALUATION_LIST: [{ LABEL: 'Accepted' }] }, saved.INSPLOT).detail).toMatchObject({ udCode: '', valuation: '', completed: '', completionDate: '' });
  });
  it('requires a matching lot and rejects invalid replies', () => {
    expect(() => parseUsageDisplayDetail(saved, 'other')).toThrow('different inspection lot');
    expect(() => parseUsageDisplayDetail({}, saved.INSPLOT)).toThrow('identity');
    expect(() => parseUsageDisplayDetail('bad json', saved.INSPLOT)).toThrow('invalid');
  });
  it('selects only the current environment and display endpoint, respecting inactive/duplicate configs', () => {
    const qas = { ...USAGE_DISPLAY_CONFIG, id: 'qas', system: 'QAS' };
    expect(selectUsageDisplayConfig([{ ...qas, system: 'DEV' }, qas], 'QAS')).toBe(qas);
    expect(() => selectUsageDisplayConfig([{ ...qas, system: 'DEV' }], 'QAS')).toThrow('No active');
    expect(() => selectUsageDisplayConfig([{ ...qas, status: 'Inactive' }], 'QAS')).toThrow('No active');
    expect(() => selectUsageDisplayConfig([qas, { ...qas, id: 'duplicate' }], 'QAS')).toThrow('Multiple active');
    expect(missingUsageDisplayConfigs([qas])).toEqual([]);
    expect(missingUsageDisplayConfigs([])).toEqual([USAGE_DISPLAY_CONFIG]);
  });
  it('sends only LIST and DETAIL to the new POST endpoint', async () => {
    sap.call.mockResolvedValueOnce({ status: 200, body: JSON.stringify([lot]) }).mockResolvedValueOnce({ status: 200, body: JSON.stringify(saved) });
    expect((await fetchUsageDisplayLots({ plant: '3750', fromDate: '', toDate: '' })).lots[0].inspectionLot).toBe(saved.INSPLOT);
    await fetchUsageDisplayDetail(saved.INSPLOT);
    expect(sap.call.mock.calls.map(call => call[1])).toEqual([{ LIST: { PLANT: '3750', FROM_DATE: '', TO_DATE: '' } }, { DETAIL: { INSPLOT: saved.INSPLOT } }]);
    for (const [config] of sap.call.mock.calls) expect(config).toMatchObject({ method: 'POST', endpointPath: USAGE_DISPLAY_ENDPOINT });
  });
  it('shows SAP no-data and error messages instead of false success', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: 101, INFO: 'Data is not available' } });
    expect(await fetchUsageDisplayLots({ plant: '3750', fromDate: '', toDate: '' })).toEqual({ lots: [], info: 'Data is not available' });
    expect(await fetchUsageDisplayDetail(saved.INSPLOT)).toEqual({ detail: null, info: 'Data is not available' });
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: 400, INFO: 'SAP denied access' } });
    await expect(fetchUsageDisplayDetail(saved.INSPLOT)).rejects.toThrow('SAP denied access');
    sap.call.mockResolvedValue({ status: 503, body: '' });
    await expect(fetchUsageDisplayDetail(saved.INSPLOT)).rejects.toThrow('HTTP 503');
  });
  it('defers Result Recording View and expands only requested read-only Split values', async () => {
    sap.call.mockImplementation(async (_config, payload) => ({ status: 200, body: payload.LIST ? [lot] : payload.DETAIL ? saved : characteristics }));
    open(); await selectLot();
    await screen.findByDisplayValue('A Accepted (OK)');
    expect(screen.queryByRole('region', { name: 'Characteristic details' })).toBeNull();
    expect(sap.call).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: /^Result\ Recording\ View$/ }));
    const split = await screen.findByRole('button', { name: /^Split$/ });
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
    fireEvent.click(split);
    const units = await screen.findByRole('table', { name: 'Split values 10' });
    expect(screen.getByLabelText('UD Code')).toHaveValue('A');
    expect(screen.getByLabelText('Valuation')).toHaveValue('A Accepted (OK)');
    expect(screen.queryByLabelText('Usage Decision Completed')).toBeNull();
    expect(screen.getByLabelText('Completion Date')).toHaveValue('16-12-2026');
    for (const input of within(screen.getByRole('region', { name: 'Usage decision details' })).getAllByRole('textbox')) expect(input).toHaveAttribute('readonly');
    expect(within(units).getAllByText('0')).toHaveLength(2);
    expect(within(units).getByText('4.02')).toBeInTheDocument();
    expect(within(units).getByText('A Accepted (OK)', { exact: true })).toBeInTheDocument();
    expect(within(units).getByText('R Rejected (not OK)', { exact: true })).toBeInTheDocument();
    expect(characteristics.CHAR[0].UNITS.map(unit => unit.VALUATION)).toEqual(['A', 'R']);
    expect(within(units).queryByRole('textbox')).toBeNull();
    for (const name of ['Save', 'Submit', 'Change Mode']) expect(screen.queryByRole('button', { name })).toBeNull();
    expect(sap.call.mock.calls.map(call => call[1])).toEqual([{ LIST: { PLANT: '3750', FROM_DATE: '', TO_DATE: '' } }, { DETAIL: { INSPLOT: saved.INSPLOT } }, { GET: { INSPLOT: saved.INSPLOT } }]);
    expect(sap.call.mock.calls[2][0].endpointPath).toBe('/dam_cal/lot_display/det?sap-client=300');
    fireEvent.click(screen.getByRole('button', { name: /^Close\ Result\ Recording\ View$/ }));
    expect(screen.queryByRole('region', { name: 'Characteristic details' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Result\ Recording\ View$/ }));
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
    fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '01-12-2026' } });
    expect(screen.getByLabelText('UD Code')).toHaveValue('');
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
  });
  it('blocks characteristics on a failed or mismatched DETAIL lookup', async () => {
    sap.call.mockImplementation(async (_config, payload) => ({ status: 200, body: payload.LIST ? [lot] : { ...saved, INSPLOT: 'other' } }));
    open(); await selectLot();
    expect(await screen.findByRole('alert')).toHaveTextContent('different inspection lot');
    expect(screen.getByLabelText('UD Code')).toHaveValue('');
    expect(sap.call).toHaveBeenCalledTimes(2);
  });
  it('ignores a late detail reply after filters change', async () => {
    let finish: (value: unknown) => void;
    sap.call.mockImplementation(async (_config, payload) => payload.LIST ? { status: 200, body: [lot] } : new Promise(resolve => { finish = resolve; }));
    open(); await selectLot();
    await screen.findByText('Usage Decision Details — Loading…');
    fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '2026-12-01' } });
    await act(async () => { finish!({ status: 200, body: saved }); });
    expect(screen.getByLabelText('UD Code')).toHaveValue('');
    expect(sap.call).toHaveBeenCalledTimes(2);
  });
  it('does not send a request if settings hydration switches the environment', async () => {
    sap.hydrate.mockImplementationOnce(async () => { sap.system = 'DEV'; return []; });
    await expect(fetchUsageDisplayDetail(saved.INSPLOT, 'QAS')).rejects.toThrow('SAP environment changed');
    expect(sap.call).not.toHaveBeenCalled();
  });
});