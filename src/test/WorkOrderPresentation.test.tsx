import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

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

function open(path: string) {
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /></Routes></MemoryRouter>);
}

describe('Work Order visual-only presentation', () => {
  for (const mode of ['create', '42']) {
    it(`retains configured fields, edits and row actions in ${mode}`, async () => {
      open(`/work-orders/${mode}`);
      const description = await screen.findByRole('textbox', { name: 'Description' });
      await waitFor(() => expect(description).toHaveValue('Live order'));
      expect(screen.getByRole('textbox', { name: 'Custom Field' })).toHaveValue('Preserved');
      expect(screen.getByRole('region', { name: 'Reference Object' })).toBeInTheDocument();
      if (mode !== 'create') expect(screen.getByRole('textbox', { name: 'Order Number' })).toBeDisabled();
      fireEvent.change(description, { target: { value: 'Retained edit' } });
      for (const [tab, noun] of [['Operations', 'operation'], ['Components', 'component']]) {
        fireEvent.mouseDown(screen.getByRole('tab', { name: tab }), { button: 0, ctrlKey: false });
        const table = await screen.findByRole('table');
        expect(within(table).getAllByRole('row')).toHaveLength(2);
        fireEvent.click(screen.getByRole('button', { name: 'Add' }));
        expect(within(table).getAllByRole('row')).toHaveLength(3);
        fireEvent.click(screen.getByRole('button', { name: `Remove ${noun} 2` }));
        expect(within(table).getAllByRole('row')).toHaveLength(2);
      }
      expect(description).toHaveValue('Retained edit');
      expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['HeaderData', 'Operations', 'Components', 'Costs', 'Partner', 'Objects', 'Additional Data', 'Location', 'Planning', 'Control']);
      expect(screen.getByRole('tab', { name: 'Costs' })).not.toBeDisabled();
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'Costs' }), { button: 0, ctrlKey: false });
      expect(screen.getByText('The order has no costs')).toBeInTheDocument();
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'HeaderData' }), { button: 0, ctrlKey: false });
      expect(screen.getByRole('textbox', { name: 'Custom Field' })).toHaveValue('Preserved');
      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Retained edit');
    });
  }
});