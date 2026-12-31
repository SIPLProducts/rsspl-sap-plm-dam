import { act, cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import CalibrationUsageDecisionChange from '@/pages/CalibrationUsageDecisionChange';
import { navSections } from '@/components/layout/AppSidebar';
import { getRoleScreenList } from '@/components/user-management/roleScreenList';

const sap = vi.hoisted(() => ({ call: vi.fn(), alert: vi.fn().mockResolvedValue({}), failSave: false }));
vi.mock('sweetalert2', () => ({ default: { fire: sap.alert } }));
vi.mock('@/lib/userManagementService', () => ({ fetchPlants: async () => ({ ok: true, plants: [] }) }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}), getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [] }));
const lot = { WERKS: '3750', PRUEFLOS: '140000000026', AUFNR: '240000000034', EQUNR: '100000136', EQKTX: 'Pressure transmitter', STATUS: 'UD ICCO' };
const saved = { INSPLOT: lot.PRUEFLOS, WERKS: lot.WERKS, AUFNR: lot.AUFNR, EQUNR: lot.EQUNR, EQKTX: lot.EQKTX, UD_MADE_CODE: 'A', UD_MADE_DATE: '2026-12-16', UD_MADE_VALUATION_LABEL: 'A Accepted (OK)', STATUS: 'UD ICCO', UD_CODES: [{ CODE: 'A', DESCRIPTION: 'Accepted', VALUATION_CODE: 'A', VALUATION_LABEL: 'A Accepted (OK)' }, { CODE: 'R', DESCRIPTION: 'Rejected', VALUATION_CODE: 'R', VALUATION_LABEL: 'R Rejected (not OK)' }] };
const choices = { INSPLOT: lot.PRUEFLOS, COMPLETION_DATE: '2026-12-31', UD_CODES: [{ CODE: 'A', TEXT: 'Accepted', VALUATION: 'A' }, { CODE: 'R', TEXT: 'Rejected', VALUATION: 'R' }] };
const characteristics = { INSPLOT: lot.PRUEFLOS, CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure', SPECIFICATIONS: '', INSPECT: 1, INSPECTED: 1, UNITS: [{ NO: '1', MEASURED_VALUE: '4.02', VALUATION: 'R' }] }] };
function open() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><MemoryRouter><CalibrationUsageDecisionChange /></MemoryRouter></QueryClientProvider>); }
async function select() {
  fireEvent.change(screen.getByLabelText('Inspection Lot', { selector: '#change-inspection-lot' }), { target: { value: lot.PRUEFLOS } });
  fireEvent.click(screen.getByRole('button', { name: /^Get Details$/ }));
  await waitFor(() => expect(screen.getByLabelText('UD Code')).toBeEnabled());
}
beforeEach(() => {
  sap.call.mockReset(); sap.alert.mockClear(); sap.failSave = false;
  sap.call.mockImplementation(async (config, payload) => ({ status: 200, body: payload.LIST ? [lot] : payload.DETAIL ? saved : payload.GET ? characteristics : payload.SAVE && sap.failSave ? { STATUS_CODE: 101, INFO: 'SAP refused the change' } : { STATUS_CODE: 200, INFO: 'Decision submitted' } }));
});
afterEach(cleanup);
it('inserts Change between Create and Display with an exact match and permission-list key', () => {
  const calibration = navSections.flatMap(s => s.items).find(i => i.title === 'Calibration')!;
  const children = calibration.children!;
  expect(children.slice(2, 5).map(c => c.title)).toEqual(['Usage Decision Create', 'Usage Decision Change', 'Usage Decision Display']);
  expect(children[3].url).toBe('/calibration/usage-decision-change');
  expect(children[3].match('/calibration/usage-decision-change')).toBe(true);
  expect(children[3].match('/calibration/usage-decision-display')).toBe(false);
  expect(getRoleScreenList().filter(s => s.key === children[3].url)).toHaveLength(1);
});
it('edits only live UD Code while keeping saved date and other details read-only', async () => {
  open(); expect(screen.getByRole('button', { name: 'UD Submit' })).toBeDisabled(); await select();
  expect(screen.getByLabelText('Completion Date')).toHaveValue('16-12-2026');
  const region = screen.getByRole('region', { name: 'Usage decision details' });
  within(region).getAllByRole('textbox').forEach(input => expect(input).toHaveAttribute('readonly'));
  expect(screen.getByRole('option', { name: 'R — Rejected' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('UD Code'), { target: { value: 'R' } });
  expect(screen.getByLabelText('UD Code')).toHaveValue('R');
  expect(screen.getByLabelText('Completion Date')).toHaveValue('16-12-2026');
  expect(screen.queryByRole('button', { name: /^Save$/ })).toBeNull();
  expect(sap.call.mock.calls.slice(0, 1).map(c => c[1])).toEqual([{ DETAIL: { INSPLOT: lot.PRUEFLOS } }]);
});
it('sends the existing SAVE then SUBMIT payloads using the saved date, not the Create date', async () => {
  open(); await select(); fireEvent.change(screen.getByLabelText('UD Code'), { target: { value: 'R' } });
  fireEvent.click(screen.getByRole('button', { name: 'UD Submit' }));
  await waitFor(() => expect(sap.alert).toHaveBeenCalledWith({ icon: 'success', text: 'Decision submitted' }));
  expect(sap.call.mock.calls.filter(c => c[1].SAVE || c[1].SUBMIT).map(c => c[1])).toEqual([{ SAVE: { INSPLOT: lot.PRUEFLOS, UD_CODE: 'R', COMPLETION_DATE: '2026-12-16' } }, { SUBMIT: { INSPLOT: lot.PRUEFLOS } }]);
});
it('does not SUBMIT when SAP refuses SAVE', async () => {
  sap.failSave = true; open(); await select(); fireEvent.click(screen.getByRole('button', { name: 'UD Submit' }));
  await waitFor(() => expect(sap.alert).toHaveBeenCalledWith({ icon: 'error', text: 'SAP refused the change' }));
  expect(sap.call.mock.calls.filter(c => c[1].SAVE)).toHaveLength(1);
  expect(sap.call.mock.calls.filter(c => c[1].SUBMIT)).toHaveLength(0);
});
it('blocks blank code without sending a write', async () => {
  open(); await select(); fireEvent.change(screen.getByLabelText('UD Code'), { target: { value: '' } }); fireEvent.click(screen.getByRole('button', { name: 'UD Submit' }));
  await waitFor(() => expect(sap.alert).toHaveBeenCalledWith(expect.objectContaining({ icon: 'error', text: 'Select a UD Code before saving.' })));
  expect(sap.call.mock.calls.some(c => c[1].SAVE)).toBe(false);
});
it('blocks missing saved date rather than silently using today', async () => {
  const original = sap.call.getMockImplementation()!;
  sap.call.mockImplementation(async (config, payload) => payload.DETAIL && config.endpointPath.includes('usage_change') ? { status: 200, body: { ...saved, UD_MADE_DATE: '' } } : original(config, payload));
  open(); await select(); fireEvent.click(screen.getByRole('button', { name: 'UD Submit' }));
  await waitFor(() => expect(sap.alert).toHaveBeenCalledWith(expect.objectContaining({ icon: 'error', text: expect.stringContaining('saved Completion Date') })));
  expect(sap.call.mock.calls.some(c => c[1].SAVE)).toBe(false);
});
it('defers read-only Result Recording View and Split without SAP SPLIT or writes', async () => {
  open(); await select(); expect(sap.call.mock.calls.some(c => c[1].GET)).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: /^Result Recording View$/ }));
  fireEvent.click(await screen.findByRole('button', { name: /^Split$/ }));
  const units = await screen.findByRole('table', { name: 'Split values 10' });
  expect(within(units).getByText('R Rejected (not OK)')).toBeInTheDocument();
  expect(within(units).queryByRole('textbox')).toBeNull();
  expect(sap.call.mock.calls.filter(c => c[1].GET).map(c => c[1])).toEqual([{ GET: { INSPLOT: lot.PRUEFLOS } }]);
  expect(sap.call.mock.calls.some(c => c[1].SPLIT || c[1].SAVE || c[1].SUBMIT)).toBe(false);
});
it('clears the selected decision on input changes and ignores late replies', async () => {
  let finish: (value: unknown) => void;
  sap.call.mockImplementation(async (_config, payload) => payload.LIST ? { status: 200, body: [lot] } : new Promise(resolve => { finish = resolve; }));
  open(); fireEvent.change(screen.getByLabelText('Inspection Lot', { selector: '#change-inspection-lot' }), { target: { value: lot.PRUEFLOS } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findByText('Usage Decision Details — Loading…');
  fireEvent.change(screen.getByLabelText('Inspection Lot', { selector: '#change-inspection-lot' }), { target: { value: 'different-lot' } });
  await act(async () => { finish!({ status: 200, body: { STATUS_CODE: 101, INFO: 'No data' } }); });
  expect(screen.getByLabelText('UD Code')).toHaveValue(''); expect(screen.getByRole('button', { name: 'UD Submit' })).toBeDisabled();
});

it('shows only Inspection Lot at the top and blocks blank entry without any SAP request', () => {
  open();
  const entry = screen.getByRole('region', { name: 'Inspection lot entry' });
  expect(within(entry).getAllByRole('textbox')).toHaveLength(1);
  expect(within(entry).queryByLabelText('Plant')).toBeNull();
  expect(screen.queryByLabelText('From Date')).toBeNull();
  expect(screen.queryByLabelText('To Date')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Inspection Lot is required.');
  expect(sap.call).not.toHaveBeenCalled();
});
it('loads the entered lot directly with no LIST request and retains View', async () => {
  open(); await select();
  expect(sap.call.mock.calls.map(c => c[1])).toEqual([{ DETAIL: { INSPLOT: lot.PRUEFLOS } }]);
  expect(screen.getByRole('button', { name: /^View$/ })).toBeEnabled();
  expect(sap.call.mock.calls[0][0].endpointPath).toBe('/dam_cal/usage_change/udc?sap-client=300');
  expect(screen.getByRole('region', { name: 'Inspection lots' })).toHaveTextContent('UD ICCO');
  expect(screen.getByLabelText('Plant', { selector: '#saved-Plant' })).toHaveValue('3750');
  fireEvent.change(screen.getByLabelText('Inspection Lot', { selector: '#change-inspection-lot' }), { target: { value: 'new-lot' } });
  expect(screen.getByRole('button', { name: 'UD Submit' })).toBeDisabled();
  expect(screen.getByLabelText('Completion Date')).toHaveValue('');
  expect(screen.queryByRole('button', { name: /^View$/ })).toBeNull();
});
it.each([
  [{ ...saved, INSPLOT: 'different-lot' }, 'different inspection lot'],
  [{ STATUS_CODE: 101, INFO: 'No saved decision' }, 'No saved decision'],
])('does not enable a decision from mismatched or no-data replies', async (reply, message) => {
  sap.call.mockResolvedValue({ status: 200, body: reply });
  open();
  fireEvent.change(screen.getByLabelText('Inspection Lot', { selector: '#change-inspection-lot' }), { target: { value: lot.PRUEFLOS } });
  fireEvent.click(screen.getByRole('button', { name: 'Get Details' }));
  await screen.findAllByText(new RegExp(message));
  expect(screen.getByRole('button', { name: 'UD Submit' })).toBeDisabled();
  expect(sap.call).toHaveBeenCalledTimes(1);
});
