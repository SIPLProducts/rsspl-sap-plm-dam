import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { WorkOrderUnitField } from '@/components/work-orders/WorkOrderUnitField';

const fetchUnits = vi.hoisted(() => vi.fn());
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: fetchUnits }));
vi.mock('@/lib/sapWorkOrderF4', () => ({ fetchWorkOrderF4Options: vi.fn() }));
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  fetchUnits.mockResolvedValue([{ value: 'H', text: 'Hour' }, { value: 'MIN', text: 'Minute' }]);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function Rows({ alias, readOnly = false }: { alias: string; readOnly?: boolean }) {
  const [values, setValues] = useState(['H', 'H']);
  return <>{values.map((value, i) => <WorkOrderUnitField key={i} aliases={[alias]} label={`Unit ${i + 1}`} readOnly={readOnly} onChange={next => setValues(old => old.map((v, n) => n === i ? next : v))}>
    <input aria-label={`Unit ${i + 1}`} value={value} readOnly={readOnly} onChange={e => setValues(old => old.map((v, n) => n === i ? e.target.value : v))} />
  </WorkOrderUnitField>)}</>;
}

it('shares the loaded list with a picker mounted before the first search', async () => {
  render(<Rows alias="ARBEH" />);
  fireEvent.keyDown(screen.getByLabelText('Unit 1'), { key: 'F4' });
  fireEvent.click(await screen.findByRole('option', { name: 'MIN - Minute' }));
  fireEvent.click(screen.getByRole('button', { name: 'Select unit 2' }));
  fireEvent.click(await screen.findByRole('option', { name: 'H - Hour' }));
  expect(screen.getByLabelText('Unit 1')).toHaveValue('MIN');
  expect(screen.getByLabelText('Unit 2')).toHaveValue('H');
  expect(fetchUnits).toHaveBeenCalledWith('units');
  expect(fetchUnits).toHaveBeenCalledTimes(1);
});

it.each(['ARBEH', 'UN_WORK', 'DAUNE', 'DAUNORE', 'DURATION_NORMAL_UNIT'])('%s supports F4 on the second row without changing the first', async alias => {
  render(<Rows alias={alias} />);
  fireEvent.keyDown(screen.getByLabelText('Unit 2'), { key: 'F4' });
  fireEvent.change(await screen.findByPlaceholderText('Search code or description'), { target: { value: 'Minute' } });
  fireEvent.click(await screen.findByRole('option', { name: 'MIN - Minute' }));
  expect(screen.getByLabelText('Unit 2')).toHaveValue('MIN');
  expect(screen.getByLabelText('Unit 1')).toHaveValue('H');
  fireEvent.change(screen.getByLabelText('Unit 2'), { target: { value: 'D' } });
  expect(screen.getByLabelText('Unit 2')).toHaveValue('D');
  fireEvent.click(screen.getByRole('button', { name: 'Select unit 2' }));
  expect(await screen.findByRole('option', { name: 'H - Hour' })).toBeVisible();
});

it('keeps Display read-only without search buttons', () => {
  render(<Rows alias="ARBEH" readOnly />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Unit 2')).toHaveAttribute('readonly');
});

it('leaves non-unit fields without a unit search button', () => {
  render(<Rows alias="DAUNO" />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});