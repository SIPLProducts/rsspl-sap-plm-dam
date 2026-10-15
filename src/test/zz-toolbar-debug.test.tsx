import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { describe, expect, it, vi } from 'vitest';
import WorkOrders from '@/pages/WorkOrders';

const fixture = vi.hoisted(() => ({
  row: { OrderNumber: '42', Description: 'Live order', OrderType: 'ZM01', Priority: '2', Status: 'REL', PlanningPlant: '', PlannerGroup: '', WorkCenter: '', FunctionalLocation: '', Equipment: '', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: { AUFNR: '42' } },
  fields: [{ sapParameter: 'AUFNR', uiFieldName: 'Order Number' }],
}));
vi.mock('@/lib/sapWorkOrders', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/sapWorkOrders')>(), fetchWorkOrderDisplayData: vi.fn().mockResolvedValue({ rows: [fixture.row], fields: fixture.fields }) }));

class RO { observe() {} unobserve() {} disconnect() {} }
(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??= RO;

describe('debug toolbar', () => {
  it('dumps html', async () => {
    render(<TooltipProvider><MemoryRouter initialEntries={['/work-orders']}><Routes><Route path="/work-orders" element={<WorkOrders />} /></Routes></MemoryRouter></TooltipProvider>);
    await waitFor(() => screen.findByRole('checkbox', { name: 'Select work order 42' }));
    const toolbar = screen.getByLabelText('Selected work order');
    console.log('TOOLBAR_COUNT', document.querySelectorAll('[aria-label="Selected work order"]').length);
    console.log('TOOLBAR_HTML>>>', toolbar.outerHTML.slice(0, 6000), '<<<END');
    const wrappers = document.querySelectorAll('.recharts-tooltip-wrapper');
    console.log('RECHARTS_WRAPPERS', wrappers.length);
    console.log('RELEASE_IN_DOM', document.body.innerHTML.includes('Release'));
    expect(true).toBe(true);
    cleanup();
  });
});
