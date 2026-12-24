import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import OrderConfirmationActualDataDialog from '@/components/order-confirmation/OrderConfirmationActualDataDialog';
import { buildMassCreatePayload } from '@/lib/orderConfirmationMassCreate';

const fetchUnits = vi.hoisted(() => vi.fn());
vi.mock('@/lib/sapFunctionalLocationF4', () => ({ fetchFunctionalLocationF4Options: fetchUnits }));
vi.mock('@/lib/sapWorkOrderF4', () => ({ fetchWorkOrderF4Options: vi.fn() }));
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  fetchUnits.mockResolvedValue([{ value: 'H', text: 'Hour' }, { value: 'MIN', text: 'Minute' }]);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([
  ['Actual Work Unit', 'ACTUAL_WORK', 'UNIT'],
  ['Actual Work Unit', 'ISMNW', 'ISMNE'],
  ['Actual Work Unit', 'WORKHOURS', 'ARBEH'],
  ['Remaining Work Unit', 'REMAINING_WORK', 'REMAINING_WORK_UNIT'],
  ['Remaining Work Unit', 'OFMNW', 'OFMNU'],
  ['Actual Duration Unit', 'ACTUAL_DURATION', 'ACTUAL_DURATION_UNIT'],
  ['Actual Duration Unit', 'IDAUR', 'IDAUE'],
])('%s searches and updates only the current %s/%s keys', async (label, quantityKey, unitKey) => {
  const original = { OPERATION: '0010', [quantityKey]: '2', [unitKey]: 'H' };
  const second = { ...original, OPERATION: '0020' };
  let rows = [original, second];
  function Harness() {
    const [lines, setLines] = useState(rows);
    const [index, setIndex] = useState(0);
    rows = lines;
    return <OrderConfirmationActualDataDialog open onOpenChange={() => {}} order="42" lines={lines} index={index} onIndexChange={setIndex}
      onChange={(i, key, value) => setLines(old => old.map((row, n) => n === i ? { ...row, [key]: value } : row))} />;
  }
  render(<Harness />);
  fireEvent.keyDown(screen.getByLabelText(label), { key: 'F4' });
  fireEvent.change(await screen.findByPlaceholderText('Search code or description'), { target: { value: 'Minute' } });
  fireEvent.click(await screen.findByRole('option', { name: 'MIN - Minute' }));
  expect(rows).toEqual([{ ...original, [unitKey]: 'MIN' }, second]);
  const template = { ACTION: 'MASS_CREATE', CONFIRMATIONS: [{ CONFIRMATION_INPUT: { [quantityKey]: '', [unitKey]: '' } }] };
  expect(buildMassCreatePayload(template, '42', [rows[0]]).CONFIRMATIONS[0].CONFIRMATION_INPUT).toEqual({ [quantityKey]: '2', [unitKey]: 'MIN' });
  fireEvent.click(screen.getByRole('button', { name: 'Next line' }));
  expect(screen.getByLabelText(label)).toHaveValue('H');
  fireEvent.click(screen.getByRole('button', { name: `Select ${label.toLowerCase()}` }));
  fireEvent.click(await screen.findByRole('option', { name: 'H - Hour' }));
  fireEvent.change(screen.getByLabelText(label), { target: { value: 'D' } });
  expect(rows).toEqual([{ ...original, [unitKey]: 'MIN' }, { ...second, [unitKey]: 'D' }]);
});

it('does not offer unit F4 for Plant, read-only totals or missing unit fields', () => {
  render(<OrderConfirmationActualDataDialog open onOpenChange={() => {}} order="42" index={0} onIndexChange={() => {}} onChange={vi.fn()}
    lines={[{ WORK_CENTER: '3750P', PLANT: '3750', ACTUAL_WORK: '2', TOTAL_ACTUAL_DURATION: '4', TOTAL_ACTUAL_DURATION_UNIT: 'H' }]} />);
  expect(screen.queryByRole('button', { name: /^Select / })).not.toBeInTheDocument();
  expect(screen.getByDisplayValue('H')).toBeDisabled();
  expect(screen.getByDisplayValue('3750')).not.toBeDisabled();
});