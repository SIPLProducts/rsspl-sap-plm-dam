import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';
const fixture = vi.hoisted(() => ({ plant: '3750', maintenance: '3751' }));
function config() {
  return { id: 'pairs', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify({ AUFNR: '', KTEXT: '', INGPR: '', VAPLZ: '', IWERK: '', SWERK: '', QMNUM: '' }), fields: ['AUFNR', 'KTEXT', 'INGPR', 'VAPLZ', 'IWERK', 'SWERK', 'QMNUM'].map(sapParameter => ({ sapParameter, uiFieldName: ({ INGPR: 'Planner Group', VAPLZ: 'Main Work Center', IWERK: 'Planning Plant', SWERK: 'Maintenance Plant', QMNUM: 'Notification Number', KTEXT: 'Description' } as Record<string, string>)[sapParameter] ?? 'Order Number' })) };
}
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapConfigs: vi.fn(async () => [config()]), fetchSapSystems: vi.fn(async () => []), fetchMiddlewareSettings: vi.fn(async () => ({})) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn(async () => ({ row: { OrderNumber: '42', Description: 'Paired fields order', NotificationNumber: '110000000518', WorkCenter: '3750OP', PlannerGroup: 'OPR', PlanningPlant: fixture.plant, SapResponse: { AUFNR: '42', KTEXT: 'Paired fields order', QMNUM: '110000000518', INGPR: 'OPR', VAPLZ: '3750OP', IWERK: fixture.plant, SWERK: fixture.maintenance, VAWRK: '9999' }, Operations: [], Components: [] }, fields: [] })) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn(async () => ({ ...config(), method: 'PUT' })) }));
vi.mock('@/components/shared/SapF4PickerButton', async original => ({ ...await original<typeof import('@/components/shared/SapF4PickerButton')>(), SapF4PickerButton: ({ field, onSelect }: { field: string; onSelect: (code: string, text: string) => void }) => <button onClick={() => onSelect('3750CI', 'Civil')}>Choose {field}</button> }));
afterEach(() => { cleanup(); fixture.plant = '3750'; fixture.maintenance = '3751'; });
async function open(path = '/work-orders/42') {
 render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /><Route path="/notifications/:notificationNumber/display" element={<div>Notification display destination</div>} /></Routes></MemoryRouter></TooltipProvider>);
 await waitFor(() => expect(screen.getByRole('group', { name: 'Planner Group / Planning Plant' })).toBeInTheDocument());
 return screen.getByRole('region', { name: 'Person responsible' });
}
it('retains distinct plant values and existing manual and work center search bindings', async () => {
 const card = await open();
 const planner = within(card).getByRole('group', { name: 'Planner Group / Planning Plant' });
 const work = within(card).getByRole('group', { name: 'Work Centre / Plant' });
 expect(within(planner).getByLabelText('Planner Group')).toHaveValue('OPR');
 expect(within(planner).getByLabelText('Planning Plant')).toHaveValue('3750');
 expect(within(work).getByLabelText('Main Work Center')).toHaveValue('3750OP');
 expect(within(work).getByLabelText('Maintenance Plant')).toHaveValue('3751');
 expect(within(card).queryByLabelText('Plant', { exact: true })).not.toBeInTheDocument();
 expect(within(card).queryByLabelText('Work Center Plant', { exact: true })).not.toBeInTheDocument();
 expect(within(card).getByLabelText('Person Responsible')).toBeInTheDocument();
 expect(within(card).getByLabelText('Notification Number')).toBeInTheDocument();
 expect(within(card).getByLabelText('Maintenance Activity Type')).toBeInTheDocument();
 fireEvent.change(within(planner).getByLabelText('Planner Group'), { target: { value: 'ELE' } });
 expect(within(planner).getByLabelText('Planner Group')).toHaveValue('ELE');
 fireEvent.change(within(planner).getByLabelText('Planning Plant'), { target: { value: '3752' } });
 expect(within(planner).getByLabelText('Planning Plant')).toHaveValue('3752');
 expect(within(work).getByLabelText('Maintenance Plant')).toHaveValue('3751');
 fireEvent.click(within(work).getByRole('button', { name: 'Choose arbpl' }));
 expect(within(work).getByLabelText('Main Work Center')).toHaveValue('3750CI');
 fireEvent.change(within(work).getByLabelText('Maintenance Plant'), { target: { value: '3753' } });
 expect(within(work).getByLabelText('Maintenance Plant')).toHaveValue('3753');
 expect(within(planner).getByLabelText('Planning Plant')).toHaveValue('3752');
});
it.each([['/work-orders/create', false], ['/work-orders/42/display', true]])('shares the paired Person responsible layout in %s', async (path, display) => {
 const card = await open(path);
 expect(within(card).getByRole('group', { name: 'Planner Group / Planning Plant' })).toBeInTheDocument();
 expect(within(card).getByRole('group', { name: 'Work Centre / Plant' })).toBeInTheDocument();
 expect(within(card).queryByLabelText('Plant', { exact: true })).not.toBeInTheDocument();
 expect(within(card).queryByLabelText('Work Center Plant', { exact: true })).not.toBeInTheDocument();
 expect(within(card).getByLabelText('Planning Plant')).toBeInTheDocument();
 expect(within(card).getByLabelText('Maintenance Plant')).toBeInTheDocument();
 if (display) {
   expect(within(card).getByLabelText('Planning Plant')).toHaveValue('3750');
   expect(within(card).getByLabelText('Maintenance Plant')).toHaveValue('3751');
 }
 const notification = within(card).getByLabelText('Notification Number');
 expect(notification.closest('.work-order-field')).toHaveClass('work-order-notification-field');
 expect(notification).toHaveValue(display ? '110000000518' : '');
 if (display) expect(notification.parentElement).toHaveClass('work-order-notification-value');
});

it.each(['', 'ZZZZ'])('retains Planning Plant blanks and existing Maintenance Plant defaulting', async value => {
 fixture.plant = value; fixture.maintenance = value;
 const card = await open();
 expect(within(card).getByLabelText('Planning Plant')).toHaveValue(value);
 expect(within(card).getByLabelText('Maintenance Plant')).toHaveValue(value || '9999');
});

it.each(['/work-orders/create', '/work-orders/42', '/work-orders/42/display'])('places Notification after Maintenance Activity without changing bindings in %s', async path => {
 const card = await open(path);
 const person = within(card).getByLabelText('Person Responsible');
 const activity = within(card).getByLabelText('Maintenance Activity Type');
 const notification = within(card).getByLabelText('Notification Number');
 expect(person.compareDocumentPosition(activity) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(activity.compareDocumentPosition(notification) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 for (const input of [person, activity, notification]) expect(input.closest('.work-order-person-single-field')).not.toBeNull();
 if (path === '/work-orders/create') {
   fireEvent.change(notification, { target: { value: '110000000519' } });
   expect(notification).toHaveValue('110000000519');
   fireEvent.change(notification, { target: { value: '' } });
   expect(notification).toHaveValue('');
 }
});

it('preserves the Notification value and display navigation', async () => {
 const card = await open();
 const notification = within(card).getByLabelText('Notification Number');
 expect(notification).toHaveValue('110000000518');
 expect(notification.closest('.work-order-field')).toHaveClass('work-order-notification-field');
 expect(notification.parentElement).toHaveClass('work-order-notification-value');
 fireEvent.click(within(card).getByRole('button', { name: 'View notification' }));
 expect(await screen.findByText('Notification display destination')).toBeInTheDocument();
});
