import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import OrderConfirmationTimeInput, { showConfirmationTime, storeConfirmationTime } from '@/components/order-confirmation/OrderConfirmationTimeInput';
import OrderConfirmationActualDataDialog from '@/components/order-confirmation/OrderConfirmationActualDataDialog';
import { buildMassCreatePayload } from '@/lib/orderConfirmationMassCreate';
import { buildOrderConfirmationPayload } from '@/lib/sapOrderConfirmation';

afterEach(cleanup);
describe('Order Confirmation time selection', () => {
  it.each(['', '00:00:00', '24:00:00', '173506'])('preserves %s when opened and closed', value => {
    const change = vi.fn();
    render(<OrderConfirmationTimeInput label="Work Start Time" value={value} onChange={change} />);
    expect(screen.getByRole('textbox')).toHaveValue(showConfirmationTime(value));
    fireEvent.click(screen.getByRole('button', { name: 'Choose Work Start Time' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(change).not.toHaveBeenCalled();
  });
  it('retains compact format for picker selections and leaves manual blanks intact', () => {
    expect(storeConfirmationTime('18:42:09', '173506')).toBe('184209');
    expect(storeConfirmationTime('', '173506')).toBe('');
    expect(storeConfirmationTime('18:42:09', '17:35:06')).toBe('18:42:09');
  });
  it('updates all three existing row keys and preserves other rows and Save contracts', () => {
    let rows: Record<string, string>[] = [];
    function Harness() {
      const [lines, setLines] = useState([
        { OPERATION: '0010', WORK_START_DATE: '20261218', WORK_START_TIME: '173506', WORK_FINISH_DATE: '20261218', WORK_FINISH_TIME: '18:00:00', FORECAST_END_DATE: '', FORECAST_END_TIME: '24:00:00' },
        { OPERATION: '0020', WORK_START_DATE: '', WORK_START_TIME: '080000', WORK_FINISH_DATE: '', WORK_FINISH_TIME: '090000', FORECAST_END_DATE: '', FORECAST_END_TIME: '' },
      ]);
      rows = lines;
      return <OrderConfirmationActualDataDialog open onOpenChange={() => {}} lines={lines} index={0} onIndexChange={() => {}} order="210000000341" onChange={(i, key, value) => setLines(prev => prev.map((row, n) => n === i ? { ...row, [key]: value } : row))} />;
    }
    render(<Harness />);
    for (const label of ['Work Start Time', 'Work Finish Time', 'Forecast End Time']) {
      fireEvent.click(screen.getByRole('button', { name: `Choose ${label}` }));
      fireEvent.change(screen.getByLabelText(`${label} hours`), { target: { value: '19' } });
      fireEvent.change(screen.getByLabelText(`${label} minutes`), { target: { value: '42' } });
      fireEvent.change(screen.getByLabelText(`${label} seconds`), { target: { value: '09' } });
      fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      expect(screen.getByRole('textbox', { name: label })).toHaveValue('19:42:09');
    }
    expect(rows[0]).toMatchObject({ WORK_START_TIME: '194209', WORK_FINISH_TIME: '19:42:09', FORECAST_END_TIME: '19:42:09' });
    expect(rows[1]).toMatchObject({ WORK_START_TIME: '080000', WORK_FINISH_TIME: '090000', FORECAST_END_TIME: '' });
    const template = { ACTION: 'MASS_CREATE', CONFIRMATIONS: [{ CONFIRMATION_INPUT: { WORK_START_TIME: '', WORK_FINISH_TIME: '', FORECAST_END_TIME: '' } }] };
    expect(buildMassCreatePayload(template, '210000000341', [rows[0]]).CONFIRMATIONS[0].CONFIRMATION_INPUT).toEqual({ WORK_START_TIME: '194209', WORK_FINISH_TIME: '194209', FORECAST_END_TIME: '194209' });
    expect(buildOrderConfirmationPayload({ bodyTemplate: '{"ISDZ":"","IEDZ":""}' }, { ISDZ: rows[0].WORK_START_TIME, IEDZ: rows[0].WORK_FINISH_TIME })).toMatchObject({ ISDZ: '194209', IEDZ: '19:42:09' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Work Start Time' }), { target: { value: '' } });
    expect(rows[0].WORK_START_TIME).toBe('');
  });
});