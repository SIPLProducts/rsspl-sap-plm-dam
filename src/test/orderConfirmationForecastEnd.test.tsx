import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import OrderConfirmationActualDataDialog from '@/components/order-confirmation/OrderConfirmationActualDataDialog';

afterEach(cleanup);

it('shows SAP zero Forecast End exactly and keeps its existing key when replaced', () => {
  let rows: Record<string, string>[] = [];
  function Harness() {
    const [lines, setLines] = useState([{ OPERATION: '0010', FORECAST_END_DATE: '0000-00-00', FORECAST_END_TIME: '00:00:00' }]);
    rows = lines;
    return <OrderConfirmationActualDataDialog open onOpenChange={() => {}} lines={lines} index={0} onIndexChange={() => {}} order="42"
      onChange={(i, key, value) => setLines(prev => prev.map((row, n) => n === i ? { ...row, [key]: value } : row))} />;
  }
  render(<Harness />);
  const date = screen.getByLabelText('Forecast End');
  expect(date).toHaveValue('0000-00-00');
  expect(date).toHaveAttribute('type', 'text');
  expect(screen.getByRole('textbox', { name: 'Forecast End Time' })).toHaveValue('00:00:00');
  fireEvent.change(date, { target: { value: '2026-12-28' } });
  expect(rows[0]).toMatchObject({ FORECAST_END_DATE: '2026-12-28', FORECAST_END_TIME: '00:00:00' });
  expect(screen.getByLabelText('Forecast End')).toHaveAttribute('type', 'date');
  expect(screen.getByLabelText('Forecast End')).toHaveValue('2026-12-28');
});
