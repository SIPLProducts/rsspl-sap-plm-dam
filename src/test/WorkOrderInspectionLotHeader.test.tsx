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
  return { sapResponse, config, lot: undefined as unknown, equipment: '100000065' };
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
      SapResponse: { ...fixture.sapResponse, EQUNR: fixture.equipment, ...(fixture.lot === undefined ? {} : { LOT_NO: fixture.lot }) },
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

afterEach(() => { cleanup(); fixture.lot = undefined; fixture.equipment = '100000065'; });

async function openHeader(mode: string) {
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[mode === 'Display' ? '/work-orders/42/display' : mode === 'Change' ? '/work-orders/42' : '/work-orders/create']}>
        <Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /></Routes>
      </MemoryRouter>
    </TooltipProvider>,
  );
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(mode === 'Create' ? '' : 'Display order'));
  return mode === 'Create' ? document.querySelector('.work-order-page-heading') as HTMLElement : screen.getByRole('region', { name: `${mode} Work Order header` });
}

describe('Response-only inspection lot header', () => {
  it.each(['Change', 'Display'])('shows the fetched lot beside Equipment in %s', async mode => {
    fixture.lot = '000140000039';
    const header = await openHeader(mode);
    const slot = header.querySelector('[data-header-field="EQUNR"]')!;
    expect(within(slot as HTMLElement).getByText('Inspection Lot', { exact: true })).toBeInTheDocument();
    expect(slot.querySelector('[data-header-field="LOT_NO"] dd')).toHaveTextContent('000140000039');
    expect(within(slot as HTMLElement).getByText('100000065', { exact: true })).toBeInTheDocument();
    expect(Array.from(header.querySelectorAll('.work-order-facts > div')).map(e => e.getAttribute('data-header-field'))).toEqual(['AUART', 'PRIOK', 'BUKRS', 'EQUNR', 'SWERK', 'IWERK', 'GEWRK', 'TPLNR', 'TXT04', 'STATUS']);
  });
  it.each(['Change', 'Display'])('shows lot even without Equipment in %s', async mode => {
    fixture.lot = '240000000047'; fixture.equipment = '';
    const header = await openHeader(mode);
    expect(within(header).getByText('240000000047', { exact: true })).toBeInTheDocument();
    expect(within(header).queryByText('Equipment', { exact: true })).not.toBeInTheDocument();
  });
  for (const mode of ['Change', 'Display']) it.each([undefined, null, '', '   '])(`omits absent lot in ${mode}: %s`, async lot => {
    fixture.lot = lot;
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, LOT_NO: 'TEMPLATE-MUST-NOT-APPEAR' });
    const header = await openHeader(mode);
    expect(within(header).queryByText('Inspection Lot', { exact: true })).not.toBeInTheDocument();
    expect(within(header).queryByText('TEMPLATE-MUST-NOT-APPEAR')).not.toBeInTheDocument();
    expect(within(header).getByText('100000065', { exact: true })).toBeInTheDocument();
  });
  it('does not add the inspection lot to Create', async () => {
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, LOT_NO: 'TEMPLATE-MUST-NOT-APPEAR' });
    const header = await openHeader('Create');
    expect(within(header).queryByText('Inspection Lot')).not.toBeInTheDocument();
  });
});
