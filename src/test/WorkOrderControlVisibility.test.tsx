import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

const response = { AUFNR: '42', KTEXT: 'Control order', NETWORK_PROFILE: 'RSPL', RSORD: '2' };
const config = {
  id: 'control-visibility', name: 'Create Work Order', method: 'POST', status: 'Active',
  bodyTemplate: JSON.stringify(response),
  fields: [
    { sapParameter: 'AUFNR', uiFieldName: 'Order Number' },
    { sapParameter: 'KTEXT', uiFieldName: 'Description' },
    { sapParameter: 'NETWORK_PROFILE', uiFieldName: 'Network Profile' },
    { sapParameter: 'RSORD', uiFieldName: 'Res./Purc. req.' },
  ],
};

vi.mock('@/lib/sapConfig', async original => ({
  ...await original<typeof import('@/lib/sapConfig')>(),
  fetchSapConfigs: vi.fn(async () => [config]),
  fetchSapSystems: vi.fn(async () => []),
  fetchMiddlewareSettings: vi.fn(async () => ({})),
}));
vi.mock('@/lib/sapWorkOrderLookup', () => ({
  fetchWorkOrderLookupData: vi.fn(async () => ({
    row: { OrderNumber: '42', Description: 'Control order', OrderType: 'ZM01', Priority: '2', SapResponse: response, Operations: [], Components: [] },
    fields: [],
  })),
}));
vi.mock('@/lib/sapWorkOrderChange', async original => ({
  ...await original<typeof import('@/lib/sapWorkOrderChange')>(),
  getChangeWorkOrderConfig: vi.fn(async () => ({ ...config, method: 'PUT' })),
}));

afterEach(cleanup);

async function open(path: string) {
  render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/work-orders/create" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} />
    <Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} />
  </Routes></MemoryRouter></TooltipProvider>);
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(path === '/work-orders/create' ? '' : 'Control order'));
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Control' }), { button: 0, ctrlKey: false });
  await waitFor(() => expect(screen.getByRole('region', { name: 'Parameters' })).toBeInTheDocument());
}

it.each(['/work-orders/create', '/work-orders/42', '/work-orders/42/display'])('hides only the highlighted Control fields in %s', async path => {
  await open(path);
  expect(screen.queryByLabelText('Network Profile')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Res./Purc. req.')).not.toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Reservations/purchase requisitions' })).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Parameters' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Administrative data' })).toBeInTheDocument();
  expect(screen.getByLabelText('Costing Sheet')).toBeInTheDocument();
});


it.each(['/work-orders/create', '/work-orders/42'])('disables Administrative data and Parameters without disabling Planning indicator in %s', async path => {
  await open(path);
  for (const name of ['Administrative data', 'Parameters']) {
    const region = screen.getByRole('region', { name });
    const controls = within(region).getAllByRole('textbox');
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) expect(control).toBeDisabled();
  }
  expect(screen.getByRole('radio', { name: 'Planned order' })).toBeEnabled();
});
