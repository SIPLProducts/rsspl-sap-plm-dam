import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import OrderConfirmation from '@/pages/OrderConfirmation';

const fixture = vi.hoisted(() => {
  const details = {
    AUFNR: '210000000340',
    KTEXT: 'Pump overhaul',
    OPERATIONS: [
      { CONFIRMATION_NUMBER: '0000000001', OPERATION: '0010', OPERATION_SHORT_TEXT: 'Inspect pump', WORK_CENTER: 'WC-01', ACTUAL_WORK: '2.5' },
      { CONFIRMATION_NUMBER: '0000000002', OPERATION: '0020', OPERATION_SHORT_TEXT: 'Replace seal', WORK_CENTER: 'WC-02', ACTUAL_WORK: '1.0' },
    ],
  };
  return { details };
});

vi.mock('@/lib/sapConfig', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/sapConfig')>()),
  fetchSapConfigs: vi.fn().mockResolvedValue([]),
  loadSapConfigs: vi.fn().mockReturnValue([]),
}));

vi.mock('@/lib/sapOrderConfirmation', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/sapOrderConfirmation')>()),
  pickMassFetchConfig: vi.fn().mockReturnValue({ id: 'mf', name: 'Mass Fetch', method: 'POST', status: 'Active' }),
  callOrderConfirmationMassFetch: vi.fn().mockResolvedValue({ status: 200, isHtml: false, body: fixture.details, orderDetails: fixture.details }),
}));

afterEach(() => { cleanup(); delete (HTMLElement.prototype as any).offsetWidth; });

/** Renders the screen, fetches the order and returns the Time confirmation table. */
const openTable = async () => {
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 100 });
  const { container } = render(<MemoryRouter><OrderConfirmation /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Work Order Number'), { target: { value: '210000000340' } });
  fireEvent.click(screen.getByRole('button', { name: 'Fetch' }));
  await waitFor(() => expect(screen.getByRole('columnheader', { name: 'Short Text of the Operation' })).toBeInTheDocument());
  return within(container.querySelectorAll('table')[0] as HTMLElement);
};

const frozen = (el: HTMLElement) => {
  expect(el.className).toContain('sticky');
  expect(el.style.left).not.toBe('');
};
const scrolling = (el: HTMLElement) => {
  expect(el.className.includes('sticky')).toBe(false);
  expect(el.style.left).toBe('');
};

describe('Order Confirmation frozen columns', () => {
  it('keeps every column through Short Text sticky with measured offsets', async () => {
    const table = await openTable();
    const header = (name: string) => table.getByRole('columnheader', { name }) as HTMLElement;
    frozen(header('Confirmation Number'));
    frozen(header('Operation Number'));
    frozen(header('Short Text of the Operation'));
    expect(header('Confirmation Number').style.left).toBe('100px');
    expect(header('Operation Number').style.left).toBe('200px');
    expect(header('Short Text of the Operation').style.left).toBe('300px');
    expect(header('Short Text of the Operation').className).toContain('shadow-[inset_-1px_0_0_hsl(var(--border))]');
  });

  it('leaves the columns after Short Text scrolling', async () => {
    const table = await openTable();
    for (const name of ['Status', 'Work Center', 'Actual Work Confirmed']) {
      scrolling(table.getByRole('columnheader', { name }) as HTMLElement);
    }
  });

  it('freezes the same columns in the body rows', async () => {
    const table = await openTable();
    const row = within(table.getAllByRole('row')[1] as HTMLElement);
    const cell = (name: string) => (row.getByRole('textbox', { name }) as HTMLElement).closest('td') as HTMLElement;
    frozen(cell('Short Text of the Operation'));
    expect(cell('Short Text of the Operation').style.left).toBe('300px');
    frozen((row.getByText('0000000001') as HTMLElement).closest('td') as HTMLElement);
    expect((row.getByText('0000000001') as HTMLElement).closest('td')!.style.left).toBe('100px');
    scrolling(cell('Work Center'));
  });
});
