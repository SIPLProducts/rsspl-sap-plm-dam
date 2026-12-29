import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CreateWorkOrder from '@/pages/CreateWorkOrder';

const fixture = vi.hoisted(() => {
  const payload = { AUFNR: '42', KTEXT: 'Live order', FEGRP: 'COMPRESR', FECOD: '0005', FETXT: 'Excessive Noise', URGRP: 'STHNDLCD', URCOD: 'STHN', URTXT: 'Late Acceptance', QMDAT: '2026-11-26', MZEIT: '12:43:49', STRMN: '2026-11-26', LTRMN: '2026-11-27', QMNAM: 'TESTER' };
  const fields = Object.keys(payload).map(key => ({ sapParameter: key, uiFieldName: key === 'KTEXT' ? 'Description' : key }));
  const config = { id: 'fixture', name: 'Create Work Order', method: 'POST', status: 'Active', bodyTemplate: JSON.stringify(payload), fields };
  const row = { OrderNumber: '42', Description: 'Live order', OrderType: 'ZM01', Priority: '2', Status: 'REL', SapResponse: payload, Operations: [], Components: [] };
  return { payload, fields, config, row, configured: true };
});
vi.mock('@/lib/sapConfig', async original => ({ ...await original<typeof import('@/lib/sapConfig')>(), fetchSapSystems: vi.fn(async () => []), fetchMiddlewareSettings: vi.fn(async () => null), fetchSapConfigs: vi.fn(async () => [{ ...fixture.config, fields: fixture.configured ? fixture.fields : fixture.fields.slice(0, 2), bodyTemplate: JSON.stringify(fixture.configured ? fixture.payload : { AUFNR: '42', KTEXT: 'Live order' }) }]) }));
vi.mock('@/lib/sapWorkOrderLookup', () => ({ fetchWorkOrderLookupData: vi.fn(async () => ({ row: fixture.row, fields: fixture.configured ? fixture.fields : fixture.fields.slice(0, 2) })) }));
vi.mock('@/lib/sapWorkOrderChange', async original => ({ ...await original<typeof import('@/lib/sapWorkOrderChange')>(), getChangeWorkOrderConfig: vi.fn(async () => ({ ...fixture.config, method: 'PUT', fields: fixture.configured ? fixture.fields : fixture.fields.slice(0, 2), bodyTemplate: JSON.stringify(fixture.configured ? fixture.payload : { AUFNR: '42', KTEXT: 'Live order' }) })) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: vi.fn(() => ({ select: vi.fn(() => ({ order: vi.fn(async () => ({ data: [], error: null })), eq: vi.fn(async () => ({ data: [], error: null })), then: (resolve: any) => resolve({ data: [], error: null }) })) })) } }));
afterEach(cleanup);
function open(path: string) {
  render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/work-orders/create" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber" element={<CreateWorkOrder />} /><Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder />} /></Routes></MemoryRouter></TooltipProvider>);
}
describe('Change Work Order read-only notification cards', () => {
  it.each([true, false])('disables configured=%s card controls while retaining values and neighboring editing', async configured => {
    fixture.configured = configured;
    open('/work-orders/42');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Live order'));
    for (const title of ['Damage', 'Notif. dates']) {
      const card = screen.getByRole('region', { name: title });
      const controls = card.querySelectorAll('input, button, textarea');
      expect(controls.length).toBeGreaterThan(0);
      controls.forEach(control => expect(control).toBeDisabled());
    }
    const damage = screen.getByRole('region', { name: 'Damage' });
    expect(within(damage).getByDisplayValue('COMPRESR')).toBeDisabled();
    expect(within(damage).getByDisplayValue('Excessive Noise')).toBeDisabled();
    expect(within(screen.getByRole('region', { name: 'Notif. dates' })).getByDisplayValue('12:43:49')).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Description' })).not.toBeDisabled();
    expect(screen.getByLabelText('Malf.Start', { exact: true })).not.toBeDisabled();
  });
  it('keeps Create card controls enabled', async () => {
    fixture.configured = false;
    open('/work-orders/create');
    await waitFor(() => expect(screen.getByRole('region', { name: 'Damage' })).toBeInTheDocument());
    for (const title of ['Damage', 'Notif. dates']) {
      screen.getByRole('region', { name: title }).querySelectorAll('input, button').forEach(control => expect(control).not.toBeDisabled());
    }
  });
  it('retains Display read-only controls and loaded values', async () => {
    fixture.configured = false;
    open('/work-orders/42/display');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Live order'));
    for (const title of ['Damage', 'Notif. dates']) {
      screen.getByRole('region', { name: title }).querySelectorAll('input, button').forEach(control => expect(control).toBeDisabled());
    }
  });
});
