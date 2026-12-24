import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

const fixture = vi.hoisted(() => {
  const planning = { PREV_CALL: '12', MNTPLAN: '200000000043', MAINTITEM: '50', CALL_NO: 13, PRODUCTION_FINISH_DATE: '2027-01-01', LAST_ORD: '240000000035', TASK_LIST_TYPE: 'A', TASK_LISTGRP: '93', GROUP_COUNTER: '01' };
  const payload = { AUFNR: '240000000036', AUART: 'ZM04', KTEXT: 'Planning order', PLANNING: planning, OPERATIONS: [], COMPONENTS: [] };
  const config = { id: 'planning', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify({ AUFNR: '', AUART: '', KTEXT: '', WARPL: '', WAPOS: '', ABNUM: '', COMPL_DATE: '', PREV_CALL: 'template-call', OPERATIONS: [], COMPONENTS: [{ ITEMNO: '', MATNR: '', MENGE: '', MATXT: '', EINHEIT: '' }] }), fields: [['MATNR', 'Material'], ['MENGE', 'Quantity'], ['MATXT', 'Description'], ['AUFNR', 'Order Number'], ['AUART', 'Order Type'], ['KTEXT', 'Description'], ['WARPL', 'MaintenancePlan'], ['WAPOS', 'MaintItem'], ['ABNUM', 'Call Number'], ['COMPL_DATE', 'Completion Date']].map(([sapParameter, uiFieldName]) => ({ sapParameter, uiFieldName, dataType: sapParameter === 'COMPL_DATE' ? 'date' : 'string' })) };
  const row = { OrderNumber: payload.AUFNR, Description: payload.KTEXT, NotificationNumber: '', OrderType: 'ZM04', Priority: '2', Status: 'REL', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: payload, Operations: [], Components: [] };
  return { config, row, fetch: vi.fn() };
});
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([fixture.config]), fetchSapSystems: vi.fn().mockResolvedValue([]), fetchMiddlewareSettings: vi.fn().mockResolvedValue({}) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn().mockResolvedValue({ row: fixture.row, fields: [] }) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn().mockResolvedValue({ ...fixture.config, method: 'PUT' }) }));
vi.mock('@/lib/sapWorkOrderComponentFetch', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderComponentFetch')>(), fetchComponentDetails: fixture.fetch }));
afterEach(() => { cleanup(); fixture.fetch.mockReset(); });

async function open(mode: string) {
  render(<TooltipProvider><MemoryRouter initialEntries={[`/work-orders/${mode}`]}><Routes>
    <Route path="/work-orders/create" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} />
  </Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByLabelText('Description', { exact: true })).toHaveValue(mode === 'create' ? '' : 'Planning order'));
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Components' }), { button: 0, ctrlKey: false });
}

describe('Component lookup input order', () => {
  for (const first of ['Material', 'Quantity']) it(`fetches latest values with ${first} first`, async () => {
    fixture.fetch.mockImplementation(async row => ({ success: true, values: { MATXT: `Matched ${row.MENGE}` } }));
    await open('create');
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
    await open('create');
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
