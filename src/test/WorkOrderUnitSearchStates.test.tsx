import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const fetchUnits = vi.hoisted(() => vi.fn());
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: fetchUnits }));
vi.mock('@/lib/sapWorkOrderF4', () => ({ fetchWorkOrderF4Options: vi.fn() }));
beforeEach(() => {
  vi.resetModules(); fetchUnits.mockReset();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('shows failed unit lookup and Retry without changing the entered value', async () => {
  const { SapF4PickerButton } = await import('@/components/shared/SapF4PickerButton');
  fetchUnits.mockRejectedValueOnce(new Error('Unit lookup unavailable')).mockResolvedValueOnce([{ value: 'MIN', text: 'Minute' }]);
  const select = vi.fn();
  render(<><input aria-label="Work unit" defaultValue="H" /><SapF4PickerButton field="units" label="Work unit" onSelect={select} /></>);
  fireEvent.click(screen.getByRole('button', { name: 'Select work unit' }));
  expect(await screen.findByText('Unit lookup unavailable')).toBeVisible();
  expect(screen.getByLabelText('Work unit')).toHaveValue('H');
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  fireEvent.click(await screen.findByRole('option', { name: 'MIN - Minute' }));
  expect(select).toHaveBeenCalledWith('MIN', 'Minute');
});

it('shows loading then an empty list without inventing unit choices', async () => {
  const { SapF4PickerButton } = await import('@/components/shared/SapF4PickerButton');
  let resolve!: (value: []) => void;
  fetchUnits.mockReturnValue(new Promise<[]>(done => { resolve = done; }));
  const select = vi.fn();
  render(<SapF4PickerButton field="units" label="Duration unit" onSelect={select} />);
  fireEvent.click(screen.getByRole('button', { name: 'Select duration unit' }));
  expect(await screen.findByText('Loading duration unit values...')).toBeVisible();
  resolve([]);
  expect(await screen.findByText('No duration unit found.')).toBeVisible();
  expect(screen.queryByRole('option')).not.toBeInTheDocument();
  expect(select).not.toHaveBeenCalled();
});