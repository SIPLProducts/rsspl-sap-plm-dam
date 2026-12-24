import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

const fixture = vi.hoisted(() => {
  const planning = { PREV_CALL: '12', MNTPLAN: '200000000043', MAINTITEM: '50', CALL_NO: 13, PRODUCTION_FINISH_DATE: '2027-01-01', LAST_ORD: '240000000035', TASK_LIST_TYPE: 'A', TASK_LISTGRP: '93', GROUP_COUNTER: '01' };
  const payload = { AUFNR: '240000000036', AUART: 'ZM04', KTEXT: 'Planning order', PLANNING: planning, OPERATIONS: [], COMPONENTS: [] };
  const config = { id: 'planning', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify({ AUFNR: '', AUART: '', KTEXT: '', WARPL: '', WAPOS: '', ABNUM: '', COMPL_DATE: '', PREV_CALL: 'template-call', OPERATIONS: [], COMPONENTS: [] }), fields: [['PREV_CALL', 'Previous Call'], ['AUFNR', 'Order Number'], ['AUART', 'Order Type'], ['KTEXT', 'Description'], ['WARPL', 'MaintenancePlan'], ['WAPOS', 'MaintItem'], ['ABNUM', 'Call Number'], ['COMPL_DATE', 'Completion Date']].map(([sapParameter, uiFieldName]) => ({ sapParameter, uiFieldName, dataType: sapParameter === 'COMPL_DATE' ? 'date' : 'string' })) };
  const row = { OrderNumber: payload.AUFNR, Description: payload.KTEXT, NotificationNumber: '', OrderType: 'ZM04', Priority: '2', Status: 'REL', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: payload, Operations: [], Components: [] };
  return { config, row };
});
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([fixture.config]) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn().mockResolvedValue({ row: fixture.row, fields: [] }) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn().mockResolvedValue({ ...fixture.config, method: 'PUT' }) }));
afterEach(cleanup);

async function open(mode: string) {
  render(<TooltipProvider><MemoryRouter initialEntries={[`/work-orders/${mode}`]}><Routes>
    <Route path="/work-orders/create" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} />
  </Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByLabelText('Description', { exact: true })).toHaveValue(mode === 'create' ? '' : 'Planning order'));
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Planning' }), { button: 0, ctrlKey: false });
}
describe('Work Order Planning screen values', () => {
  for (const mode of ['240000000036', '240000000036/display']) {
    it(`loads configured legacy fields and response-only fields in ${mode}`, async () => {
      await open(mode);
      for (const [label, value] of [['MaintenancePlan', '200000000043'], ['MaintItem', '50'], ['Call Number', '13'], ['Completion Date', '2027-01-01'], ['Order Reference', '240000000035'], ['Task List Type', 'A'], ['Task List Group', '93'], ['Group Counter', '01']]) {
        expect(screen.getByLabelText(label, { exact: true })).toHaveValue(value);
      }
      expect(screen.queryByLabelText('Previous Call', { exact: true })).not.toBeInTheDocument();
      if (mode.endsWith('/display')) expect(screen.getByLabelText('MaintenancePlan', { exact: true })).toBeDisabled();
    });
  }
  it('keeps an edit and explicit clear across tab changes', async () => {
    await open('240000000036');
    fireEvent.change(screen.getByLabelText('MaintenancePlan', { exact: true }), { target: { value: 'user-plan' } });
    fireEvent.change(screen.getByLabelText('MaintItem', { exact: true }), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Order Reference', { exact: true }), { target: { value: '' } });
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'General Information' }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Planning' }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('MaintenancePlan', { exact: true })).toHaveValue('user-plan');
    expect(screen.getByLabelText('MaintItem', { exact: true })).toHaveValue('');
    expect(screen.getByLabelText('Order Reference', { exact: true })).toHaveValue('');
  });
  it('does not populate Create from sample values', async () => {
    await open('create');
    expect(screen.queryByLabelText('Previous Call', { exact: true })).not.toBeInTheDocument();
    for (const label of ['MaintenancePlan', 'MaintItem', 'Call Number', 'Completion Date', 'Order Reference']) expect(screen.getByLabelText(label, { exact: true })).toHaveValue('');
  });
});