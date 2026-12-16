import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MeasuringDocuments from '@/pages/MeasuringDocuments';
import type { MeasuringDocumentRow } from '@/lib/sapMeasuringDocumentList';

const mocks = vi.hoisted(() => ({ fetchList: vi.fn() }));
vi.mock('@/lib/sapMeasuringDocumentList', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/sapMeasuringDocumentList')>()),
  fetchMeasuringDocumentList: mocks.fetchList,
}));

const row = (measDoc: string, pointText: string): MeasuringDocumentRow => ({
  measDoc,
  point: measDoc === '1' ? '5' : '7',
  position: 'RUNNING HOURS',
  pointText,
  equipment: '100000052',
  date: '2026-09-25',
  time: '10:00:00',
  cancelled: '',
  reading: '',
  counter: '5840',
  difference: '10',
  unit: 'HR',
  annualEstimate: '5840',
  createdBy: 'TESTUSER',
  createdOn: '2026-09-25',
  createdAt: '10:00:00',
});

const mountTable = async () => {
  render(<MemoryRouter><MeasuringDocuments /></MemoryRouter>);
  await screen.findByText('Air Compressor Running Hours');
  await waitFor(() => expect((screen.getByRole('columnheader', { name: 'Measuring Document' }) as HTMLElement).style.left).toBe('100px'));
};

const frozen = (cell: HTMLElement, left: string) => {
  expect(cell.className).toContain('sticky');
  expect(cell.style.left).toBe(left);
};
const scrolling = (cell: HTMLElement) => {
  expect(cell.className).not.toContain('sticky');
  expect(cell.style.left).toBe('');
};

beforeEach(() => {
  mocks.fetchList.mockResolvedValue([
    row('1', 'Air Compressor Running Hours'),
    row('2', 'RDF CRANE Temperature'),
  ]);
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 100 });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth;
});

describe('Measuring Documents frozen columns', () => {
  it('freezes Select through Mea. Point Description with measured offsets', async () => {
    await mountTable();
    frozen(screen.getByLabelText('Select all documents').closest('th') as HTMLElement, '0px');
    frozen(screen.getByRole('columnheader', { name: 'Measuring Document' }) as HTMLElement, '100px');
    frozen(screen.getByRole('columnheader', { name: 'Measuring Point' }) as HTMLElement, '200px');
    const description = screen.getByRole('columnheader', { name: 'Mea. Point Description' }) as HTMLElement;
    frozen(description, '300px');
    expect(description.className).toContain('shadow-[inset_-1px_0_0_hsl(var(--border))]');
  });

  it('leaves Measuring position and every later column scrollable', async () => {
    await mountTable();
    for (const heading of ['Measuring position', 'Equipment', 'Date', 'Time', 'Reading', 'Difference', 'Annual Estimate', 'Created By', 'Created On', 'Cancelled']) {
      scrolling(screen.getByRole('columnheader', { name: heading }) as HTMLElement);
    }
  });

  it('freezes the same body cells and preserves their row values', async () => {
    await mountTable();
    const bodyRow = screen.getByLabelText('Select document 1').closest('tr') as HTMLTableRowElement;
    expect(bodyRow.cells).toHaveLength(14);
    frozen(bodyRow.cells[0], '0px');
    frozen(bodyRow.cells[1], '100px');
    frozen(bodyRow.cells[2], '200px');
    frozen(bodyRow.cells[3], '300px');
    scrolling(bodyRow.cells[4]);
    expect(bodyRow.cells[1]).toHaveTextContent('1');
    expect(bodyRow.cells[2]).toHaveTextContent('5');
    expect(bodyRow.cells[3]).toHaveTextContent('Air Compressor Running Hours');
    expect(bodyRow.cells[4]).toHaveTextContent('RUNNING HOURS');
  });

  it('keeps individual selection and Select All working without another SAP read', async () => {
    await mountTable();
    const first = screen.getByLabelText('Select document 1');
    fireEvent.click(first);
    expect(first).toBeChecked();
    expect(screen.getByRole('button', { name: 'Reverse Indicator Set' })).toBeEnabled();

    const selectAll = screen.getByLabelText('Select all documents');
    fireEvent.click(selectAll);
    expect(first).toBeChecked();
    expect(screen.getByLabelText('Select document 2')).toBeChecked();
    fireEvent.click(selectAll);
    expect(first).not.toBeChecked();
    expect(screen.getByLabelText('Select document 2')).not.toBeChecked();
    expect(mocks.fetchList).toHaveBeenCalledTimes(1);
  });
});
