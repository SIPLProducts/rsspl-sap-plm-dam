import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';
import { buildCreateWorkOrderPayload } from '@/lib/sapWorkOrderCreate';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';

const fixture = vi.hoisted(() => {
  const template = { AUFNR: '', AUART: '', KTEXT: '', ORDPLANID: '', PLKNZ: 'untouched', OPERATIONS: [], COMPONENTS: [] };
  const config = { id: 'indicator', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(template), fields: [['AUFNR', 'Order Number'], ['AUART', 'Order Type'], ['KTEXT', 'Description'], ['ORDPLANID', 'Order Planning ID']].map(([sapParameter, uiFieldName]) => ({ sapParameter, uiFieldName, dataType: 'string' })) };
  const row = { OrderNumber: '240000000036', Description: 'Indicator order', NotificationNumber: '', OrderType: 'ZM04', Priority: '', Status: 'REL', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: { AUFNR: '240000000036', KTEXT: 'Indicator order', AUART: 'ZM04', ORDPLANID: '1' as string | number, OPERATIONS: [], COMPONENTS: [] }, Operations: [], Components: [] };
  return { config, row };
});
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockImplementation(async () => [fixture.config]), fetchSapSystems: vi.fn().mockResolvedValue([]), fetchMiddlewareSettings: vi.fn().mockResolvedValue({}) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn().mockImplementation(async () => ({ row: fixture.row, fields: [] })) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn().mockImplementation(async () => ({ ...fixture.config, method: 'PUT' })) }));
afterEach(cleanup);
beforeEach(() => { fixture.row.SapResponse.ORDPLANID = '1'; });

async function open(mode = '240000000036') {
  render(<TooltipProvider><MemoryRouter initialEntries={[`/work-orders/${mode}`]}><Routes>
    <Route path="/work-orders/create" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} />
  </Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByLabelText('Description', { exact: true })).toHaveValue(mode === 'create' ? '' : 'Indicator order'));
  fireEvent.mouseDown(screen.getByRole('tab', { name: /^Control$/ }), { button: 0, ctrlKey: false });
}

describe('Work Order Indicator', () => {
  for (const [id, label] of [['1', 'Planned order'], ['2', 'Unplanned order'], ['3', 'Immediate order']] as const) it(`selects the matching radio for loaded ID ${id}`, async () => {
    fixture.row.SapResponse.ORDPLANID = id;
    await open();
    expect(screen.getByRole('radio', { name: label })).toBeChecked();
    expect(screen.getByRole('radiogroup', { name: 'Indicator' })).toBeInTheDocument();
  });
  for (const mode of ['create', '240000000036']) it(`synchronizes both controls and retains indicator edits across tabs in ${mode}`, async () => {
    await open(mode);
    const orderPlanningId = screen.getByLabelText('Order Planning ID', { exact: true });
    expect(orderPlanningId).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Unplanned order' })).toBeEnabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Unplanned order' }));
    expect(orderPlanningId).toHaveValue('2');
    expect(screen.getByRole('radio', { name: 'Unplanned order' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Immediate order' }));
    expect(orderPlanningId).toHaveValue('3');
    fireEvent.click(screen.getByRole('radio', { name: 'Planned order' }));
    expect(orderPlanningId).toHaveValue('1');
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Planning$/ }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Control$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByRole('radio', { name: 'Planned order' })).toBeChecked();
  });
  for (const id of ['', '9']) it(`does not invent a selection for ID '${id}'`, async () => {
    fixture.row.SapResponse.ORDPLANID = id;
    await open();
    const group = screen.getByRole('radiogroup', { name: 'Indicator' });
    expect(within(group).getAllByRole('radio')).toHaveLength(3);
    expect(within(group).getAllByRole('radio').some(radio => (radio as HTMLInputElement).checked)).toBe(false);
    expect(screen.getByLabelText('Order Planning ID', { exact: true })).toHaveValue(id);
  });
  it('keeps Display read-only', async () => {
    fixture.row.SapResponse.ORDPLANID = '2';
    await open('240000000036/display');
    expect(screen.getByRole('radio', { name: 'Unplanned order' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Unplanned order' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Immediate order' })).toBeDisabled();
  });
});

describe('planning ID request mapping', () => {
  for (const code of ['1', '2', '3']) {
    it(`preserves selected code ${code} in wrapped Create`, () => {
      const config = { bodyTemplate: JSON.stringify({ HEADER: { ORDPLANID: '', PLKNZ: 'unchanged' } }), bodyRootKey: 'HEADER' };
      const payload = buildCreateWorkOrderPayload(config, { ConfiguredPayload: { ORDPLANID: code, PLKNZ: 'unchanged' } }) as any;
      expect(payload.HEADER).toMatchObject({ ORDPLANID: code, PLKNZ: 'unchanged' });
    });
    for (const itemized of [false, true]) it(`preserves selected code ${code} in ${itemized ? 'itemized' : 'legacy'} Change`, () => {
      const row = itemized ? { AUFNR: '', ordplanid: '', PLKNZ: 'unchanged', OPERATIONS: [], COMPONENTS: [] } : { number: '', ordplanid: '', PLKNZ: 'unchanged' };
      const config = { bodyTemplate: JSON.stringify(itemized ? row : [row]), bodyRootKey: '' };
      const payload = buildChangeWorkOrderPayload(config, { OrderNumber: '240000000036', ConfiguredPayload: { ORDPLANID: code, PLKNZ: 'unchanged' }, SapResponse: { ORDPLANID: code === '1' ? '2' : '1', PLKNZ: 'unchanged' }, Edits: { header: { ORDPLANID: code } } }) as any;
      expect(itemized ? payload : payload[0]).toMatchObject({ ordplanid: code, PLKNZ: 'unchanged' });
    });
  }
  it('retains untouched live ID in a legacy template without adding unsupported fields', () => {
    const [payload] = buildChangeWorkOrderPayload({ bodyTemplate: '[{"number":"","ordplanid":""}]' }, { SapResponse: { AUFNR: '240000000036', ORDPLANID: '2' } }) as any;
    expect(payload.ordplanid).toBe('2');
    expect(payload).not.toHaveProperty('PLKNZ');
  });
});