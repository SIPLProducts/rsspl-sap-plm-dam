import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WorkOrders from '@/pages/WorkOrders';

const fixture = vi.hoisted(() => ({
  row: {
    OrderNumber: '42', Description: 'Live order', OrderType: 'ZM01', Priority: '2', Status: 'REL',
    PlanningPlant: '1710', PlannerGroup: 'PG1', WorkCenter: 'WC', FunctionalLocation: 'FL-01',
    Equipment: 'EQ-1', StartDate: '', EndDate: '', CreatedDate: '', SapResponse: { AUFNR: '42' },
  },
  fields: [{ sapParameter: 'AUFNR', uiFieldName: 'Order Number' }],
}));

vi.mock('@/lib/sapWorkOrders', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/sapWorkOrders')>(),
  fetchWorkOrderDisplayData: vi.fn().mockResolvedValue({ rows: [fixture.row], fields: fixture.fields }),
}));

class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??= ResizeObserverStub;

function open() {
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={['/work-orders']}><Routes><Route path="/work-orders" element={<WorkOrders />} /></Routes></MemoryRouter>
    </TooltipProvider>,
  );
}

describe('Work Order selected-order toolbar', () => {
  afterEach(cleanup);

  it('shows the selected order number and keeps Release presentation-only', async () => {
    open();
    const checkbox = await screen.findByRole('checkbox', { name: 'Select work order 42' });
    const toolbar = screen.getByLabelText('Selected work order');
    expect(toolbar).toHaveTextContent('None selected');
    expect(screen.queryByRole('button', { name: 'Clear selected work order' })).not.toBeInTheDocument();
    fireEvent.click(checkbox);
    expect(toolbar).toHaveTextContent('42');
    expect(screen.getByRole('button', { name: 'Clear selected work order' })).toBeInTheDocument();
    const release = screen.getByRole('button', { name: 'Release selected work order' });
    expect(release).toBeDisabled();
    fireEvent.click(release);
    expect(toolbar).toHaveTextContent('42');
    const techo = screen.getByRole('button', { name: 'Technically complete selected work order' });
    expect(techo).toBeDisabled();
    fireEvent.click(techo);
    expect(toolbar).toHaveTextContent('42');
    const business = screen.getByRole('button', { name: 'Business complete selected work order' });
    expect(business).toBeDisabled();
    fireEvent.click(business);
    expect(toolbar).toHaveTextContent('42');
    const cancelBusiness = screen.getByRole('button', { name: 'Cancel business completion of selected work order' });
    expect(cancelBusiness).toBeDisabled();
    fireEvent.click(cancelBusiness);
    expect(toolbar).toHaveTextContent('42');
    fireEvent.click(screen.getByRole('button', { name: 'Clear selected work order' }));
    expect(toolbar).toHaveTextContent('None selected');
  });

  it('does not navigate when the checkbox is clicked', async () => {
    open();
    await screen.findByRole('checkbox', { name: 'Select work order 42' });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select work order 42' }));
    expect(screen.getByRole('checkbox', { name: 'Select work order 42' })).toBeChecked();
    expect(screen.getByLabelText('Selected work order')).toHaveTextContent('42');
  });
});
