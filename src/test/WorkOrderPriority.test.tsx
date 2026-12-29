import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';
import { buildChangeWorkOrderPayload } from '@/lib/sapWorkOrderChange';
const fixture = vi.hoisted(() => ({ key: 'priok', priority: '2' }));
function config() {
  const payload = { AUFNR: '', KTEXT: '', ...(fixture.key ? { [fixture.key]: '' } : {}) };
  return { id: 'priority', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(payload), fields: Object.keys(payload).map(sapParameter => ({ sapParameter, uiFieldName: sapParameter === 'KTEXT' ? 'Description' : sapParameter.toUpperCase() === 'PRIOK' ? 'Priority' : sapParameter })) };
}
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn(async () => [config()]), fetchSapSystems: vi.fn(async () => []), fetchMiddlewareSettings: vi.fn(async () => ({})) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn(async () => ({ row: { OrderNumber: '42', Description: 'Priority order', OrderType: 'ZM01', Priority: fixture.priority, SapResponse: { AUFNR: '42', KTEXT: 'Priority order', ...(fixture.key ? { [fixture.key]: fixture.priority } : {}) }, Operations: [], Components: [] }, fields: [] })) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn(async () => ({ ...config(), method: 'PUT' })) }));
Element.prototype.scrollIntoView = vi.fn();
afterEach(cleanup);
async function open(mode='42') {
  render(<TooltipProvider><MemoryRouter initialEntries={[`/work-orders/${mode}`]}><Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} /></Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByLabelText('Description')).toHaveValue(mode === 'create' ? '' : 'Priority order'));
}
describe('Priority dropdown', () => {
  it.each(['PRIOK','priok',''])('uses the Create choices and retains selection with key %s', async key => {
    fixture.key=key; fixture.priority='2'; await open();
    const select=screen.getByRole('combobox', { name: 'Priority' });
    expect(select).toHaveTextContent('2 - High');
    const summary = screen.getByRole('region', { name: 'Change Work Order header' }).querySelector('[data-header-field="PRIOK"] dd');
    if (key) expect(summary).toHaveTextContent('2 - High');
    else expect(summary).not.toBeInTheDocument();
    fireEvent.keyDown(select, { key: 'Enter' });
    await screen.findByRole('option', { name: '1 - Very High' });
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['1 - Very High','2 - High','3 - Medium','4 - Low']);
    fireEvent.click(screen.getByRole('option', { name: '3 - Medium' }));
    expect(select).toHaveTextContent('3 - Medium');
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Planning' }), { button: 0, ctrlKey: false });
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'General Information' }), { button: 0, ctrlKey: false });
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveTextContent('3 - Medium');
  });
  it.each(['','9'])('preserves blank or nonstandard loaded Priority %s', async priority => {
    fixture.key='priok';fixture.priority=priority;await open();
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveTextContent(priority || 'Select priority');
    const summary = screen.getByRole('region', { name: 'Change Work Order header' }).querySelector('[data-header-field="PRIOK"] dd');
    if (priority) expect(summary).toHaveTextContent(priority);
    else expect(summary).not.toBeInTheDocument();
  });
  it('keeps Create blank and Display lowercase read-only', async () => {
    fixture.key='PRIOK';fixture.priority='2';await open('create');
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveTextContent('Select priority');
    cleanup();fixture.key='priok';await open('42/display');
    expect(screen.getByLabelText('Priority')).toBeDisabled();
    expect(screen.getByLabelText('Priority')).toHaveValue('2 - High');
    expect(screen.getByRole('region', { name: 'Display Work Order header' }).querySelector('[data-header-field="PRIOK"] dd')).toHaveTextContent('2 - High');
  });
});
describe('existing Priority request bindings', () => {
  it.each(['PRIOK','priok'])('keeps the selected code and other values under %s', key => {
    localStorage.setItem('sap_session', JSON.stringify({ user: 'PRIORITY_TEST' }));
    const payload=buildChangeWorkOrderPayload({ bodyTemplate: JSON.stringify({ AUFNR:'', [key]:'', KTEXT:'', CUSTOM:'keep', OPERATIONS:[], COMPONENTS:[] }) }, { OrderNumber:'42', Priority:'3', SapResponse: { AUFNR:'42', PRIOK:'2', KTEXT:'Priority order', CUSTOM:'keep' }, Edits:{header:{[key]:'3'}} }) as any;
    expect(payload).toMatchObject({[key]:'3',CUSTOM:'keep',KTEXT:'Priority order'});
    expect(payload).not.toHaveProperty(key === 'priok' ? 'PRIOK' : 'priok');
    localStorage.removeItem('sap_session');
  });
});
