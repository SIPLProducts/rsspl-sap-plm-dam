import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder, { buildNewCreateComponentRow, splitCreateComponents } from '@/pages/CreateWorkOrder';
import { fetchSapConfigs } from '@/lib/sapConfig';

const fixture = vi.hoisted(() => {
  const planning = { PREV_CALL: '12', MNTPLAN: '200000000043', MAINTITEM: '50', CALL_NO: 13, PRODUCTION_FINISH_DATE: '2027-01-01', LAST_ORD: '240000000035', TASK_LIST_TYPE: 'A', TASK_LISTGRP: '93', GROUP_COUNTER: '01' };
  const payload = { AUFNR: '240000000036', AUART: 'ZM04', KTEXT: 'Planning order', PLANNING: planning, OPERATIONS: [], COMPONENTS: [{ ITEMNO: '0010', MATNR: 'MAT-LIVE', EINHEIT: 'EA' }] };
  const config = { id: 'planning', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify({ AUFNR: '', AUART: '', KTEXT: '', WARPL: '', WAPOS: '', ABNUM: '', COMPL_DATE: '', PREV_CALL: 'template-call', OPERATIONS: [], COMPONENTS: [{ ITEMNO: '', MATNR: '', MENGE: '', MATXT: '', EINHEIT: '', BDTER: '20261230', Z_SAP_ONLY: 'retained' }, { ITEMNO: '', MATNR: '', MENGE: '', MATXT: '', EINHEIT: '', BDTER: '20261231', Z_SAP_ONLY: 'second-template' }] }), fields: [['MATNR', 'Material'], ['MENGE', 'Quantity'], ['MATXT', 'Description'], ['AUFNR', 'Order Number'], ['AUART', 'Order Type'], ['KTEXT', 'Description'], ['WARPL', 'MaintenancePlan'], ['WAPOS', 'MaintItem'], ['ABNUM', 'Call Number'], ['COMPL_DATE', 'Completion Date']].map(([sapParameter, uiFieldName]) => ({ sapParameter, uiFieldName, dataType: sapParameter === 'COMPL_DATE' ? 'date' : 'string' })) };
  const row = { OrderNumber: payload.AUFNR, Description: payload.KTEXT, NotificationNumber: '', OrderType: 'ZM04', Priority: '2', Status: 'REL', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: payload, Operations: [], Components: [{ ItemNumber: '0010', ComponentNumber: 'MAT-LIVE', Description: '', Quantity: 1, Unit: 'EA', ProductType: '', StorageLocation: '' }] };
  return { config, row, fetch: vi.fn() };
});
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([fixture.config]), fetchSapSystems: vi.fn().mockResolvedValue([]), fetchMiddlewareSettings: vi.fn().mockResolvedValue({}) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn().mockResolvedValue({ row: fixture.row, fields: [] }) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn().mockResolvedValue({ ...fixture.config, method: 'PUT' }) }));
vi.mock('@/lib/sapWorkOrderComponentFetch', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderComponentFetch')>(), fetchComponentDetails: fixture.fetch }));
afterEach(() => { cleanup(); fixture.fetch.mockReset(); });

async function open(mode: string, addComponent = false) {
  render(<TooltipProvider><MemoryRouter initialEntries={[`/work-orders/${mode}`]}><Routes>
    <Route path="/work-orders/create" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} />
  </Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByLabelText('Description', { exact: true })).toHaveValue(mode === 'create' ? '' : 'Planning order'));
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Components' }), { button: 0, ctrlKey: false });
  if (addComponent) fireEvent.click(screen.getByRole('button', { name: 'Add' }));
}

describe('Create component template rows', () => {
  it('keeps configured rows out of the initial visible payload', () => {
    const result = splitCreateComponents({ HEADER: 'kept', COMPONENTS: [{ ITEMNO: '0010', MATNR: 'A' }, { ITEMNO: '0020', MATNR: 'B' }] });
    expect(result.payload).toEqual({ HEADER: 'kept', COMPONENTS: [] });
    expect(result.templateRow).toEqual({ ITEMNO: '0010', MATNR: 'A' });
  });
  it('builds an Add row with blank visible values and retained hidden SAP metadata', () => {
    const row = buildNewCreateComponentRow({ ITEMNO: '0090', MATNR: 'TEMPLATE', MATXT: 'Template', MENGE: '5', EINHEIT: 'EA', PRODUCTTYPE: 'L', LGORT: 'A', BDTER: '20261230', Z_SAP_ONLY: 'retained' }, '0010');
    expect(row).toMatchObject({ ITEMNO: '0010', MATNR: '', MATXT: '', MENGE: '', EINHEIT: '', PRODUCTTYPE: '', LGORT: '', BDTER: '20261230', Z_SAP_ONLY: 'retained' });
  });
});

describe('Component lookup input order', () => {
  it('starts Create empty and adds exactly one row per Add click', async () => {
    await open('create');
    await act(async () => {});
    expect(screen.getByText('No components added. Click "Add" to add components.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Component material 1', { exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Components' }).textContent).toBe('Components');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByLabelText('Item number 1', { exact: true })).toHaveValue('0010');
    expect(screen.getByRole('tab', { name: 'Components' }).textContent).toBe('Components (1)');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByLabelText('Item number 2', { exact: true })).toHaveValue('0020');
    expect(screen.getByRole('tab', { name: 'Components' }).textContent).toBe('Components (2)');
  });
  it.each([{ mode: 'create', label: 'Create' }, { mode: '42', label: 'Change' }])('uses the latest table Required Quantity in the $label N Category popup', async ({ mode }) => {
    await open(mode, mode === 'create');
    const quantity = screen.getByLabelText('Requirement quantity 1', { exact: true });
    fireEvent.change(quantity, { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Item Category 1', { exact: true }), { target: { value: 'N' } });
    const popupQuantity = await screen.findByLabelText('MENGE');
    expect(popupQuantity).toHaveValue('2');
    fireEvent.change(popupQuantity, { target: { value: '9' } });
    fireEvent.click(screen.getByLabelText('OK'));
    expect(screen.queryByLabelText('MENGE')).not.toBeInTheDocument();
    fireEvent.change(quantity, { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open services for component 1' }));
    expect(screen.getByLabelText('MENGE')).toHaveValue('3');
  });
  it.each([{ mode: 'create', label: 'Create' }, { mode: '42', label: 'Change' }])('uses current UM on opening and reopening in $label, including explicit clears', async ({ mode }) => {
    await open(mode, mode === 'create');
    const unit = screen.getByLabelText('Unit of Measure (EA, KG, M, etc.) 1', { exact: true });
    if (mode !== 'create') expect(unit).toHaveValue('EA');
    fireEvent.change(unit, { target: { value: 'KG' } });
    fireEvent.change(screen.getByLabelText('Item Category 1', { exact: true }), { target: { value: 'N' } });
    expect(await screen.findByLabelText('MEINS', { exact: true })).toHaveValue('KG');
    expect(screen.getByLabelText('MEINS', { exact: true })).toBeDisabled();
    fireEvent.click(screen.getByLabelText('OK'));
    fireEvent.change(unit, { target: { value: 'M' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open services for component 1' }));
    expect(screen.getByLabelText('MEINS', { exact: true })).toHaveValue('M');
    fireEvent.click(screen.getByLabelText('OK'));
    fireEvent.change(unit, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Open services for component 1' }));
    expect(screen.getByLabelText('MEINS', { exact: true })).toHaveValue('');
  });
  it.each(['create', '42'])('keeps each component popup UM isolated in %s', async mode => {
    await open(mode, mode === 'create');
    fireEvent.change(screen.getByLabelText('Unit of Measure (EA, KG, M, etc.) 1', { exact: true }), { target: { value: 'KG' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.change(screen.getByLabelText('Unit of Measure (EA, KG, M, etc.) 2', { exact: true }), { target: { value: 'NOS' } });
    fireEvent.change(screen.getByLabelText('Item Category 2', { exact: true }), { target: { value: 'N' } });
    expect(await screen.findByLabelText('MEINS', { exact: true })).toHaveValue('NOS');
    fireEvent.click(screen.getByLabelText('OK'));
    fireEvent.change(screen.getByLabelText('Item Category 1', { exact: true }), { target: { value: 'N' } });
    expect(screen.getByLabelText('MEINS', { exact: true })).toHaveValue('KG');
  });
  it('does not replace a row added while the configuration is loading', async () => {
    let resolveConfigs: (value: any) => void = () => {};
    vi.mocked(fetchSapConfigs).mockImplementationOnce(() => new Promise(resolve => { resolveConfigs = resolve; }));
    await open('create');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByLabelText('Component material 1', { exact: true })).toBeInTheDocument();
    await act(async () => { resolveConfigs([fixture.config]); });
    await waitFor(() => expect(screen.getByLabelText('Component material 1', { exact: true })).toBeInTheDocument());
    expect(screen.getAllByLabelText(/^Component material /)).toHaveLength(1);
  });
  for (const mode of ['42', '42/display']) it(`keeps SAP-loaded components visible in ${mode}`, async () => {
    await open(mode);
    expect(screen.getByLabelText('Component material 1', { exact: true })).toHaveValue('MAT-LIVE');
    expect(screen.queryByText('No components added. Click "Add" to add components.')).not.toBeInTheDocument();
  });
  for (const first of ['Material', 'Quantity']) it(`fetches latest values with ${first} first`, async () => {
    fixture.fetch.mockImplementation(async row => ({ success: true, values: { MATXT: `Matched ${row.MENGE}` } }));
    await open('create', true);
    const material = screen.getByLabelText('Component material 1', { exact: true });
    const quantity = screen.getByLabelText('Requirement quantity 1', { exact: true });
    const enter = (input: HTMLElement, value: string) => { fireEvent.change(input, { target: { value } }); fireEvent.keyDown(input, { key: 'Enter' }); };
    if (first === 'Quantity') { enter(quantity, '10'); expect(fixture.fetch).not.toHaveBeenCalled(); enter(material, '300007129'); }
    else { enter(material, '300007129'); await waitFor(() => expect(fixture.fetch).toHaveBeenCalledTimes(1)); enter(quantity, '10'); }
    await waitFor(() => expect(fixture.fetch).toHaveBeenLastCalledWith(expect.objectContaining({ MATNR: '300007129', MENGE: '10' })));
    const count = fixture.fetch.mock.calls.length;
    fireEvent.blur(quantity);
    expect(fixture.fetch).toHaveBeenCalledTimes(count);
    enter(quantity, '20');
    await waitFor(() => expect(fixture.fetch).toHaveBeenLastCalledWith(expect.objectContaining({ MATNR: '300007129', MENGE: '20' })));
  });
  it('ignores an old reply after quantity changes and allows failed requests again', async () => {
    let resolveOld: (value: unknown) => void;
    fixture.fetch.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; })).mockResolvedValue({ success: false, message: 'Not found', values: {} });
    await open('create', true);
    const material = screen.getByLabelText('Component material 1', { exact: true });
    const quantity = screen.getByLabelText('Requirement quantity 1', { exact: true });
    fireEvent.change(material, { target: { value: '300007129' } });
    fireEvent.keyDown(material, { key: 'Enter' });
    fireEvent.change(quantity, { target: { value: '20' } });
    await act(async () => { resolveOld!({ success: true, values: { MATXT: 'Outdated' } }); });
    await waitFor(() => expect(screen.getByLabelText('Description 1', { exact: true })).not.toHaveValue('Outdated'));
    fireEvent.keyDown(quantity, { key: 'Enter' });
    await waitFor(() => expect(fixture.fetch).toHaveBeenCalledTimes(2));
    await act(async () => {});
    fireEvent.blur(quantity);
    await waitFor(() => expect(fixture.fetch).toHaveBeenCalledTimes(3));
  });

});
