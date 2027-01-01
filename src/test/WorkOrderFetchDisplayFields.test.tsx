import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
  return { sapResponse, config, lot: undefined as unknown, equipment: '100000065', values: {} as Record<string, unknown> };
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
      SapResponse: { ...fixture.sapResponse, ...fixture.values, EQUNR: fixture.equipment, ...(fixture.lot === undefined ? {} : { LOT_NO: fixture.lot }) },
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

afterEach(() => { cleanup(); fixture.lot = undefined; fixture.equipment = '100000065'; fixture.values = {}; });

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


const fields = [
  ['ABCIND', 'ABCKZ', 'ABC Indicator', 'Location'],
  ['SORTFIELD', 'EQFNR', 'Sort Field', 'Location'],
  ['CATEGORY_IND', 'AUTYP', 'Category Ind', 'Control'],
  ['PROFWOC', 'MAINT_PROFILE', 'Maint. Profile', 'Control'],
  ['PROFEXT', 'EXT_PROFILE', 'Extern. Profile', 'Control'],
  ['PROFMAT', 'MAT_PROFILE', 'Mat. Profile', 'Control'],
];
async function openTab(tab: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name: tab }), { button: 0, ctrlKey: false });
  await waitFor(() => expect(screen.getByRole('tab', { name: tab })).toHaveAttribute('data-state', 'active'));
}
describe('Work Order fetched Location and Control values', () => {
  it.each(['Change', 'Display'])('uses new response keys rather than legacy/template values in %s', async mode => {
    fixture.values = Object.fromEntries(fields.flatMap(([key, legacy], index) => [[key, `000${index}`], [legacy, 'OLD']]));
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, ...Object.fromEntries(fields.map(([, legacy]) => [legacy, 'TEMPLATE'])) });
    await openHeader(mode);
    for (const tab of ['Location', 'Control']) {
      await openTab(tab);
      for (const [index, [, , label, section]] of fields.entries()) if (section === tab) {
        const input = screen.getByRole('textbox', { name: label });
        expect(input).toHaveValue(`000${index}`);
        if (mode === 'Display') expect(input).toBeDisabled();
      }
    }
  });
  for (const mode of ['Change', 'Display']) it.each([undefined, null, '', '   '])(`never shows template samples for empty new values in ${mode}: %s`, async value => {
    fixture.values = Object.fromEntries(fields.flatMap(([key, legacy]) => value === undefined ? [] : [[key, value], [legacy, 'OLD']]));
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, ...Object.fromEntries(fields.map(([, legacy]) => [legacy, 'TEMPLATE'])) });
    await openHeader(mode);
    for (const tab of ['Location', 'Control']) {
      await openTab(tab);
      for (const [, , label, section] of fields) if (section === tab) expect(screen.getByRole('textbox', { name: label })).toHaveValue(value === '   ' ? '   ' : '');
    }
  });
  it('retains legacy response values when new keys are absent and retains Change edits', async () => {
    fixture.values = Object.fromEntries(fields.map(([, legacy]) => [legacy, 'LEGACY']));
    await openHeader('Change');
    await openTab('Location');
    const input = screen.getByRole('textbox', { name: 'ABC Indicator' });
    expect(input).toHaveValue('LEGACY');
    fireEvent.change(input, { target: { value: 'EDITED' } });
    expect(input).toHaveValue('EDITED');
    fireEvent.change(input, { target: { value: '' } });
    expect(input).toHaveValue('');
    await openTab('Control');
    for (const [, , label, section] of fields) if (section === 'Control') expect(screen.getByRole('textbox', { name: label })).toHaveValue('LEGACY');
  });
  it('keeps Create Control labels unchanged', async () => {
    await openHeader('Create');
    await openTab('Control');
    expect(screen.getByRole('textbox', { name: 'MaintProfile' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Maint. Profile' })).not.toBeInTheDocument();
  });
});
