import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';
import { fetchWorkOrderEquipment } from '@/lib/sapWorkOrderEquipmentFetch';

const fixture = vi.hoisted(() => {
  const payload = { AUFNR: '42', KTEXT: 'Live order', TPLNR: 'FL-01', Z_CUSTOM: 'Preserved', OPERATIONS: [{ ACTIVITY: '0010', LTXA1: 'Inspect' }], COMPONENTS: [{ ITEMNO: '0010', MATNR: 'MAT-01' }] };
  const fields = [{ sapParameter: 'AUFNR', uiFieldName: 'Order Number' }, { sapParameter: 'KTEXT', uiFieldName: 'Description' }, { sapParameter: 'TPLNR', uiFieldName: 'Functional Location' }, { sapParameter: 'Z_CUSTOM', uiFieldName: 'Custom Field' }, { sapParameter: 'OPERATIONS[].ACTIVITY', uiFieldName: 'Operation Number' }, { sapParameter: 'OPERATIONS[].LTXA1', uiFieldName: 'Operation Text' }, { sapParameter: 'COMPONENTS[].ITEMNO', uiFieldName: 'Item Number' }, { sapParameter: 'COMPONENTS[].MATNR', uiFieldName: 'Material' }];
  const config = { id: 'fixture', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(payload), fields };
  const row = { OrderNumber: '42', Description: 'Live order', NotificationNumber: '', OrderType: 'ZM01', Priority: '2', Status: 'REL', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: 'FL-01', Equipment: '', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: payload, Operations: [{ OperationNumber: '0010', OperationText: 'Inspect', ActivityType: '', WorkHours: 1, NumberOfPersons: 1, Unit: 'H' }], Components: [{ ItemNumber: '0010', ComponentNumber: 'MAT-01', Description: '', Quantity: 1, Unit: 'EA', ProductType: '', StorageLocation: '' }] };
  return { config, row, fields };
});

vi.mock('@/lib/sapConfig', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn().mockResolvedValue([fixture.config]) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn().mockResolvedValue({ row: fixture.row, fields: fixture.fields }) }));
vi.mock('@/lib/sapWorkOrderChange', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn().mockResolvedValue({ ...fixture.config, method: 'PUT' }) }));
afterEach(cleanup);
vi.mock('@/lib/sapWorkOrderEquipmentFetch', () => ({ fetchWorkOrderEquipment: vi.fn() }));

function open(path: string) {
  render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /></Routes></MemoryRouter></TooltipProvider>);
}

describe('Work Order visual-only presentation', () => {
  it('fetches on Enter once and retains destination edits made during loading', async () => {
    let finish: (values: { TPLNR: string; VAWRK: string }) => void = () => {};
    vi.mocked(fetchWorkOrderEquipment).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    open('/work-orders/42');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Live order'));
    const equipment = screen.getByRole('textbox', { name: 'Equipment' });
    fireEvent.change(equipment, { target: { value: 'EQ-DYNAMIC' } });
    fireEvent.keyDown(equipment, { key: 'Enter' });
    fireEvent.keyDown(equipment, { key: 'Enter' });
    expect(fetchWorkOrderEquipment).toHaveBeenCalledTimes(1);
    expect(fetchWorkOrderEquipment).toHaveBeenCalledWith('EQ-DYNAMIC');
    fireEvent.change(screen.getByRole('textbox', { name: 'Functional Location' }), { target: { value: 'USER-EDIT' } });
    finish({ TPLNR: 'SAP-LOCATION', VAWRK: 'LIVE-WC-PLANT' });
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Work Center Plant' })).toHaveValue('LIVE-WC-PLANT'));
    expect(screen.getByRole('textbox', { name: 'Functional Location' })).toHaveValue('USER-EDIT');
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Live order');
  });
  for (const mode of ['create', '42']) {
    it(`retains configured fields, edits and row actions in ${mode}`, async () => {
      open(`/work-orders/${mode}`);
      const create = mode === 'create';
      await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(create ? '' : 'Live order'));
      const description = screen.getByRole('textbox', { name: 'Description' });
      expect(screen.getByRole('textbox', { name: 'Custom Field' })).toHaveValue(create ? '' : 'Preserved');
      if (create) expect(screen.getByRole('textbox', { name: 'Equipment' })).toHaveValue('');
      expect(screen.getByRole('region', { name: 'Technical Object' })).toBeInTheDocument();
      if (mode !== 'create') {
        const order = screen.getByRole('textbox', { name: 'Order Number' });
        expect(order).not.toBeDisabled();
        fireEvent.change(order, { target: { value: 'UI order label' } });
      }
      fireEvent.change(description, { target: { value: 'Retained edit' } });
      for (const [tab, noun] of [['Operations', 'operation'], ['Components', 'component']]) {
        fireEvent.mouseDown(screen.getByRole('tab', { name: tab }), { button: 0, ctrlKey: false });
        const table = await screen.findByRole('table');
        const removals = () => within(table).queryAllByRole('button', { name: new RegExp(`^Remove ${noun}`) }).length;
        const base = removals();
        expect(base).toBe(create ? 0 : 1);
        fireEvent.click(screen.getByRole('button', { name: 'Add' }));
        await waitFor(() => expect(removals()).toBe(base + 1));
        fireEvent.click(screen.getByRole('button', { name: `Remove ${noun} ${base + 1}` }));
        await waitFor(() => expect(removals()).toBe(base));
      }
      expect(description).toHaveValue('Retained edit');
      expect(screen.getAllByRole('tab').map(tab => tab.getAttribute('aria-label'))).toEqual(['General Information', 'Operations', 'Components', 'Costs', 'Partner', 'Objects', 'Additional Data', 'Location', 'Planning', 'Control']);
      expect(screen.getByRole('tab', { name: 'Costs' })).not.toBeDisabled();
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'Costs' }), { button: 0, ctrlKey: false });
      expect(screen.getByText('The order has no costs')).toBeInTheDocument();
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'General Information' }), { button: 0, ctrlKey: false });
      expect(screen.getByRole('textbox', { name: 'Custom Field' })).toHaveValue(create ? '' : 'Preserved');
      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Retained edit');
      if (mode !== 'create') {
        for (const [tab, table, field] of [['Objects', 'Object List', 'Equipment'], ['Partner', 'Partner', 'Name'], ['Costs', 'Cost overview', 'Value cat. descript.'], ['Costs', 'Key figures', 'Key figure text']]) {
          fireEvent.mouseDown(screen.getByRole('tab', { name: tab }), { button: 0, ctrlKey: false });
          fireEvent.click(screen.getByRole('button', { name: `Add ${table} row` }));
          const cell = screen.getByRole('textbox', { name: `${field} 1` });
          fireEvent.change(cell, { target: { value: `UI-only ${table}` } });
          fireEvent.mouseDown(screen.getByRole('tab', { name: 'General Information' }), { button: 0, ctrlKey: false });
          fireEvent.mouseDown(screen.getByRole('tab', { name: tab }), { button: 0, ctrlKey: false });
          expect(screen.getByRole('textbox', { name: `${field} 1` })).toHaveValue(`UI-only ${table}`);
          fireEvent.click(screen.getByRole('button', { name: `Remove ${table} row 1` }));
        }
        fireEvent.mouseDown(screen.getByRole('tab', { name: 'Location' }), { button: 0, ctrlKey: false });
        const room = screen.getByRole('textbox', { name: 'Room' });
        fireEvent.change(room, { target: { value: 'UI room' } });
        fireEvent.mouseDown(screen.getByRole('tab', { name: 'General Information' }), { button: 0, ctrlKey: false });
        expect(screen.getByRole('textbox', { name: 'Order Number' })).toHaveValue('UI order label');
        fireEvent.mouseDown(screen.getByRole('tab', { name: 'Location' }), { button: 0, ctrlKey: false });
        expect(screen.getByRole('textbox', { name: 'Room' })).toHaveValue('UI room');
      }
    });
  }

  it('keeps the edit header Release and Business Completion actions unconnected and absent on create', async () => {
    open('/work-orders/42');
    const release = await screen.findByRole('button', { name: 'Release work order' });
    expect(release).toBeDisabled();
    const business = screen.getByRole('button', { name: 'Business complete work order' });
    expect(business).toBeDisabled();
    fireEvent.click(business);
    cleanup();
    open('/work-orders/create');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Release work order' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Business complete work order' })).not.toBeInTheDocument();
  });
});