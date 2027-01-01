import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterAll, beforeAll, afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';
import { workOrderFetchDisplayValue } from '@/components/work-orders/workOrderPresentation';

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
      { sapParameter: 'AUFNR', uiFieldName: 'Order Number', dataType: 'String' },
      { sapParameter: 'KTEXT', uiFieldName: 'Description', dataType: 'String' },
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

const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
beforeAll(() => { HTMLElement.prototype.scrollIntoView = vi.fn(); });
afterAll(() => { HTMLElement.prototype.scrollIntoView = originalScrollIntoView; });
afterEach(() => { cleanup(); fixture.lot = undefined; fixture.equipment = '100000065'; fixture.values = {}; fixture.config.fields = fixture.config.fields.filter(field => field.sapParameter !== 'OP_INCR'); fixture.config.bodyTemplate = JSON.stringify(fixture.sapResponse); });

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
  ['ABCIND', 'ABCKZ', 'ABC Indicator', 'Additional Data'],
  ['SORTFIELD', 'EQFNR', 'Sort Field', 'Additional Data'],
  ['CATEGORY_IND', 'AUTYP', 'Category Ind', 'Control'],
  ['PROFWOC', 'MAINT_PROFILE', 'Maint. Profile', 'Control'],
  ['PROFEXT', 'EXT_PROFILE', 'Extern. Profile', 'Control'],
  ['PROFMAT', 'MAT_PROFILE', 'Mat. Profile', 'Control'],
];
function expectField(mode: string, label: string, value: string) {
  if (mode === 'Change' && label === 'ABC Indicator') {
    expect(screen.getByRole('combobox', { name: label }).textContent).toBe(value);
  } else {
    const input = screen.getByRole('textbox', { name: label });
    expect(input).toHaveValue(value);
    if (mode === 'Display') expect(input).toBeDisabled();
  }
}
async function chooseAbc(label: string) {
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'ABC Indicator' }), { key: 'ArrowDown' });
  fireEvent.click(await screen.findByRole('option', { name: label }));
}
async function openTab(tab: string) {
  fireEvent.mouseDown(screen.getByRole('tab', { name: tab }), { button: 0, ctrlKey: false });
  await waitFor(() => expect(screen.getByRole('tab', { name: tab })).toHaveAttribute('data-state', 'active'));
}
describe('Work Order fetched Location and Control values', () => {
  it.each(['Change', 'Display'])('uses new response keys rather than legacy/template values in %s', async mode => {
    fixture.values = Object.fromEntries(fields.flatMap(([key, legacy], index) => [[key, `000${index}`], [legacy, 'OLD']]));
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, ...Object.fromEntries(fields.map(([, legacy]) => [legacy, 'TEMPLATE'])) });
    await openHeader(mode);
    for (const tab of ['Additional Data', 'Control']) {
      await openTab(tab);
      for (const [index, [, , label, section]] of fields.entries()) if (section === tab) {
        expectField(mode, label, `000${index}`);
      }
    }
  });
  for (const mode of ['Change', 'Display']) it.each([undefined, null, '', '   '])(`never shows template samples for empty new values in ${mode}: %s`, async value => {
    fixture.values = Object.fromEntries(fields.flatMap(([key, legacy]) => value === undefined ? [] : [[key, value], [legacy, 'OLD']]));
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, ...Object.fromEntries(fields.map(([, legacy]) => [legacy, 'TEMPLATE'])) });
    await openHeader(mode);
    for (const tab of ['Additional Data', 'Control']) {
      await openTab(tab);
      for (const [, , label, section] of fields) if (section === tab) expectField(mode, label, value === '   ' ? '   ' : '');
    }
  });
  it('retains legacy response values when new keys are absent and retains Change edits', async () => {
    fixture.values = Object.fromEntries(fields.map(([, legacy]) => [legacy, 'LEGACY']));
    await openHeader('Change');
    await openTab('Additional Data');
    const input = screen.getByRole('combobox', { name: 'ABC Indicator' });
    expect(input).toHaveTextContent('LEGACY');
    await chooseAbc('A - High Critical');
    expect(input).toHaveTextContent('A');
    await chooseAbc('Clear selection');
    expect(input).toHaveTextContent(/^$/);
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

describe('Editable ABC Indicator dropdown', () => {
  for (const mode of ['Create', 'Change']) it.each([
    ['1', '1 - High'], ['2', '2 - Medium'], ['3', '3 - Low'],
    ['A', 'A - High Critical'], ['B', 'B - Medium Critical'], ['C', 'C - Low Critical'],
  ])(`selects %s and allows clearing in ${mode}`, async (code, label) => {
    fixture.values = { ABCIND: '2' };
    await openHeader(mode);
    await openTab('Additional Data');
    const input = screen.getByRole('combobox', { name: 'ABC Indicator' });
    if (mode === 'Change') expect(input).toHaveTextContent('2');
    await chooseAbc(label);
    expect(input).toHaveTextContent(code);
    await openTab('Control');
    await openTab('Additional Data');
    expect(screen.getByRole('combobox', { name: 'ABC Indicator' })).toHaveTextContent(code);
    await chooseAbc('Clear selection');
    expect(screen.getByRole('combobox', { name: 'ABC Indicator' })).toHaveTextContent(/^$/);
  });
});

describe('ABCINDIC Fetch response binding', () => {
  for (const mode of ['Change', 'Display']) it.each(['ABCINDIC', 'abcindic'])(`shows %s in existing Location field in ${mode}`, async key => {
    fixture.values = { [key]: 'A', SORTFIELD: 'SAP-SORT' };
    await openHeader(mode);
    await openTab('Additional Data');
    expectField(mode, 'ABC Indicator', 'A');
    expect(screen.getAllByLabelText(/^ABC Indicator$/)).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: /^Sort Field$/ })).toHaveValue('SAP-SORT');
    if (mode === 'Change') {
      await chooseAbc('B - Medium Critical');
      await openTab('Control'); await openTab('Additional Data');
      expectField(mode, 'ABC Indicator', 'B');
      await chooseAbc('Clear selection');
      await openTab('Control'); await openTab('Additional Data');
      expectField(mode, 'ABC Indicator', '');
    }
  });
  it.each([
    [{ ABCINDIC: 'A', ABCIND: 'B', ABCKZ: 'C' }, 'A'],
    [{ abcindic: 'C' }, 'C'], [{ ABCINDIC: 1 }, '1'],
    [{ ABCINDIC: '', ABCIND: 'B' }, ''], [{ ABCINDIC: null, ABCIND: 'B' }, ''],
    [{ ABCIND: 'B', ABCKZ: 'C' }, 'B'], [{ ABCKZ: 'C' }, 'C'], [{}, ''],
  ])('resolves SAP keys without losing preferred blanks: %j', (response, expected) => {
    expect(workOrderFetchDisplayValue(response, ['ABCKZ'])).toBe(expected);
  });
});

describe('OpAct Increment initial default', () => {
  it.each(['Create', 'Change'])('keeps string zeros for a numeric-configured increment in %s', async mode => {
    fixture.config.fields.push({ sapParameter: 'OP_INCR', uiFieldName: 'Op./act. incrmt', dataType: 'Integer' });
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, OP_INCR: '' });
    fixture.values = { OP_INCR: '' };
    await openHeader(mode); await openTab('Control');
    const input = screen.getByRole('textbox', { name: 'Op./act. incrmt' });
    await waitFor(() => expect(input).toHaveValue('0010'));
    fireEvent.change(input, { target: { value: '0030' } });
    expect(input).toHaveValue('0030');
  });
  for (const mode of ['Create', 'Change']) it.each([undefined, null, ''])(`defaults a blank increment to 0010 in ${mode}: %s`, async value => {
    fixture.values = value === undefined ? {} : { OP_INCR: value };
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, OP_INCR: value });
    await openHeader(mode);
    await openTab('Control');
    const input = screen.getByRole('textbox', { name: 'Op./act. incrmt' });
    await waitFor(() => expect(input).toHaveValue('0010'));
    fireEvent.change(input, { target: { value: '0020' } });
    expect(input).toHaveValue('0020');
    await openTab('Additional Data'); await openTab('Control');
    expect(screen.getByRole('textbox', { name: 'Op./act. incrmt' })).toHaveValue('0020');
    fireEvent.change(screen.getByRole('textbox', { name: 'Op./act. incrmt' }), { target: { value: '' } });
    await openTab('Additional Data'); await openTab('Control');
    expect(screen.getByRole('textbox', { name: 'Op./act. incrmt' })).toHaveValue('');
  });
  it.each(['Create', 'Change', 'Display'])('preserves existing 0030 in %s', async mode => {
    fixture.values = { OP_INCR: '0030' };
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, OP_INCR: '0030' });
    await openHeader(mode); await openTab('Control');
    expect(screen.getByRole('textbox', { name: 'Op./act. incrmt' })).toHaveValue('0030');
  });
  it('does not invent a default in Display', async () => {
    fixture.values = { OP_INCR: '' };
    fixture.config.bodyTemplate = JSON.stringify({ ...fixture.sapResponse, OP_INCR: '' });
    await openHeader('Display'); await openTab('Control');
    expect(screen.getByRole('textbox', { name: 'Op./act. incrmt' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Op./act. incrmt' })).toBeDisabled();
  });
});


describe('Organization and Location within Additional Data', () => {
  it.each(['Create', 'Change', 'Display'])('shows all unique fields in one combined card in %s', async mode => {
    fixture.values = { KOKRS: '1000', BUKRS: '3116', PRCTR: 'P1', SWERK: '3764', RESPCCTR: 'R1', KOSTL: 'C1', ABCINDIC: 'A', SORTFIELD: 'SAP-SORT', OBJECTCLASS: 'OC', MAIN_PLANT: '3750', STORT: 'HIDDEN' };
    await openHeader(mode);
    expect(screen.queryByRole('tab', { name: 'Location' })).not.toBeInTheDocument();
    await openTab('Additional Data');
    const section = screen.getByRole('region', { name: 'Organization and Location' });
    const labels = Array.from(section.querySelectorAll('label')).map(label => label.textContent);
    expect(labels).toEqual(['Company Code', 'Controlling Area', 'Responsible CCtr', 'Profit Center', 'Object Class', 'Main Plant', 'Maintenance Plant', 'Cost Center', 'ABC Indicator', 'Sort Field']);
    expect(screen.queryByRole('region', { name: 'Organization' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Location' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Account assignment' })).not.toBeInTheDocument();
    if (mode !== 'Create') {
      for (const [label, value] of [['Company Code', '3116'], ['Controlling Area', '1000'], ['Responsible CCtr', 'R1'], ['Profit Center', 'P1'], ['Object Class', 'OC'], ['Main Plant', '3750'], ['Maintenance Plant', '3764'], ['Cost Center', 'C1'], ['Sort Field', 'SAP-SORT']]) {
        const input = within(section).getByRole('textbox', { name: label });
        expect(input).toHaveValue(value);
        if (mode === 'Display') expect(input).toBeDisabled();
      }
    }
    if (mode !== 'Display') {
      fireEvent.change(within(section).getByRole('textbox', { name: 'Sort Field' }), { target: { value: 'EDITED' } });
      await openTab('Control'); await openTab('Additional Data');
      expect(within(screen.getByRole('region', { name: 'Organization and Location' })).getByRole('textbox', { name: 'Sort Field' })).toHaveValue('EDITED');
    }
  });
});
