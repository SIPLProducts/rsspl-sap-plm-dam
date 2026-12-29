import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

const fixture = vi.hoisted(() => ({ mapped: true, code: '3750OP', internal: '3750', planningPlant: undefined as string | undefined }));
function config() {
  return { id: 'work-center', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify({ AUFNR: '', KTEXT: '', VAPLZ: '', IWERK: '8888' }), fields: ['AUFNR', 'KTEXT', ...(fixture.mapped ? ['VAPLZ'] : [])].map(sapParameter => ({ sapParameter, uiFieldName: sapParameter === 'VAPLZ' ? 'Main Work Center' : sapParameter === 'KTEXT' ? 'Description' : 'Order Number' })) };
}
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn(async () => [config()]), fetchSapSystems: vi.fn(async () => []), fetchMiddlewareSettings: vi.fn(async () => ({})) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn(async () => ({ row: { OrderNumber: '42', Description: 'Order text is not work center text', WorkCenter: fixture.internal, PlanningPlant: fixture.planningPlant ?? '9999', SapResponse: { AUFNR: '42', KTEXT: 'Order text is not work center text', GEWRK: fixture.internal, VAPLZ: fixture.code, PLANT: '9999', plant: '7777', ...(fixture.planningPlant === undefined ? {} : { IWERK: fixture.planningPlant }), ORG_DATA: { RESPCCTR: '3750302010', RESPCCTR_DESC: '3750EL-Electrical De' } }, Operations: [], Components: [] }, fields: [] })) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn(async () => ({ ...config(), method: 'PUT' })) }));
vi.mock('@/components/shared/SapF4PickerButton', async original => ({ ...await original<typeof import('@/components/shared/SapF4PickerButton')>(), SapF4PickerButton: ({ field, onSelect }: { field: string; onSelect: (code: string, text: string) => void }) => <button onClick={() => onSelect('3750CI', 'CIVIL DEPARTMENT')}>Choose {field}</button> }));
afterEach(() => { cleanup(); fixture.planningPlant = undefined; });
async function open() {
  render(<TooltipProvider><MemoryRouter initialEntries={['/work-orders/42']}><Routes><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /></Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByLabelText('Description')).toHaveValue('Order text is not work center text'));
  const header = screen.getByRole('region', { name: 'Change Work Order header' });
  const card = screen.getByRole('region', { name: 'Person responsible' });
  return { header, input: within(card).getByRole('textbox', { name: /^Main Work Center$/ }) };
}
describe('Change header Main Work Center', () => {
  it('shows the supplied SAP code without borrowing the cost center description', async () => {
    fixture.mapped = true; fixture.code = '3750EL';
    const { header, input } = await open();
    expect(input).toHaveValue('3750EL');
    expect(within(header).getByText('3750EL', { exact: true })).toBeInTheDocument();
    expect(within(header).queryByText('3750EL-Electrical De')).not.toBeInTheDocument();
  });
  it.each([true, false])('matches the card rather than internal GEWRK, mapped=%s', async mapped => {
    fixture.mapped = mapped; fixture.code = '3750OP';
    const { header, input } = await open();
    expect(input).toHaveValue('3750OP');
    expect(within(header).getByText('3750OP', { exact: true })).toBeInTheDocument();
    expect(within(header).queryByText('3750', { exact: true })).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: '3750EL' } });
    expect(within(header).getByText('3750EL', { exact: true })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '' } });
    expect(within(header).queryByText('Main Work Center', { exact: true })).not.toBeInTheDocument();
  });
  it('shows only matching F4 descriptions and discards them on manual edits', async () => {
    fixture.mapped = true; fixture.code = '3750OP';
    const { header, input } = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Choose arbpl' }));
    expect(input).toHaveValue('3750CI');
    expect(within(header).getByText('CIVIL DEPARTMENT', { exact: true })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '3750EL' } });
    expect(within(header).queryByText('CIVIL DEPARTMENT')).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: '3750CI' } });
    expect(within(header).queryByText('CIVIL DEPARTMENT')).not.toBeInTheDocument();
  });
});
describe('Change header Planning Plant', () => {
  it('uses only IWERK and labels it Planning Plant', async () => {
    fixture.planningPlant = '3750';
    const { header } = await open();
    expect(within(header).getByText('Planning Plant', { exact: true })).toBeInTheDocument();
    expect(header.querySelector('[data-header-field="IWERK"] dd')).toHaveTextContent('3750');
    expect(within(header).queryByText('Plant', { exact: true })).not.toBeInTheDocument();
    expect(within(header).queryByText('9999', { exact: true })).not.toBeInTheDocument();
    expect(within(header).queryByText('7777', { exact: true })).not.toBeInTheDocument();
  });
  it.each(['', undefined])('never falls back to Plant or a template when IWERK is %s', async value => {
    fixture.planningPlant = value;
    const { header } = await open();
    expect(within(header).queryByText('Planning Plant', { exact: true })).not.toBeInTheDocument();
    expect(header.querySelector('[data-header-field="IWERK"]')).not.toBeInTheDocument();
  });
});