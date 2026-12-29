import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

const fixture = vi.hoisted(() => {
  const sapResponse = {
    AUFNR: '42',
    KTEXT: 'Display order',
    AUART: 'ZM01',
    PRIOK: '2',
    BUKRS: '3116',
    EQUNR: '100000065',
    SWERK: '3750',
    IWERK: '3751',
    GEWRK: '3750OP',
    TPLNR: '3750-BOILR1-GRATE1',
    TXT04: 'CLSD JBFI',
    STATUS: 'Closed',
  };
  const config = {
    id: 'display-header',
    name: 'Create Work Order',
    method: 'POST',
    status: 'Active',
    bodyTemplate: JSON.stringify(sapResponse),
    fields: [
      { sapParameter: 'AUFNR', uiFieldName: 'Order Number' },
      { sapParameter: 'KTEXT', uiFieldName: 'Description' },
    ],
  };
  return { sapResponse, config };
});

vi.mock('@/lib/sapConfig', async original => ({
  ...await original<typeof import('@/lib/sapConfig')>(),
  fetchSapConfigs: vi.fn(async () => [fixture.config]),
  fetchSapSystems: vi.fn(async () => []),
  fetchMiddlewareSettings: vi.fn(async () => ({})),
}));
vi.mock('@/lib/sapWorkOrderLookup', () => ({
  fetchWorkOrderLookupData: vi.fn(async () => ({
    row: {
      OrderNumber: '42',
      Description: 'Display order',
      SapResponse: fixture.sapResponse,
      Operations: [],
      Components: [],
    },
    fields: [],
  })),
}));
vi.mock('@/lib/sapWorkOrderChange', async original => ({
  ...await original<typeof import('@/lib/sapWorkOrderChange')>(),
  getChangeWorkOrderConfig: vi.fn(async () => ({ ...fixture.config, method: 'PUT' })),
}));

afterEach(cleanup);

async function openDisplay() {
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={['/work-orders/42/display']}>
        <Routes><Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} /></Routes>
      </MemoryRouter>
    </TooltipProvider>,
  );
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Display order'));
  return screen.getByRole('region', { name: 'Display Work Order header' });
}

describe('Display Work Order header', () => {
  it('matches the Change field order without duplicating Equipment or Functional Location', async () => {
    const header = await openDisplay();
    const keys = Array.from(header.querySelectorAll('.work-order-facts > [data-header-field]'))
      .map(element => element.getAttribute('data-header-field'));
    expect(keys).toEqual(['AUART', 'PRIOK', 'BUKRS', 'EQUNR', 'SWERK', 'IWERK', 'GEWRK', 'TPLNR', 'TXT04', 'STATUS']);
    expect(header.querySelector('.work-order-reference')).not.toBeInTheDocument();
    expect(within(header).getByText('Planning Plant', { exact: true })).toBeInTheDocument();
    expect(header.querySelector('[data-header-field="PRIOK"] dd')).toHaveTextContent('2 - High');
    expect(header.querySelector('[data-header-field="IWERK"] dd')).toHaveTextContent('3751');
    expect(header.querySelector('[data-header-field="GEWRK"] dd')).toHaveTextContent('3750OP');
    expect(header.querySelector('[data-header-field="EQUNR"] dd')).toHaveTextContent('100000065');
    expect(header.querySelector('[data-header-field="TPLNR"] dd')).toHaveTextContent('3750-BOILR1-GRATE1');
  });

  it('keeps Display read-only and retains Change and Close instead of Save and Cancel', async () => {
    const header = await openDisplay();
    expect(within(header).getByRole('button', { name: 'Change' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Description' })).toBeDisabled();
  });
});
