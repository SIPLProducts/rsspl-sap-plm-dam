import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CalibrationDisplayCharacteristics, formatMeasuredValue } from '@/components/calibration/CalibrationDisplayCharacteristics';
import { CalibrationCharacteristics } from '@/components/calibration/CalibrationCharacteristics';
import type { InspectionCharacteristic } from '@/components/calibration/calibrationRecordingData';
afterEach(cleanup);
const rows: InspectionCharacteristic[] = ['10', '20'].map(number => ({ number, characteristics: `Pressure ${number}`, specifications: '4 ± 0.04', inspect: '2', inspected: '2', values: [{ number: 'UP', unit: 'UP', measuredValue: '0', originalValue: '0', valuation: 'A', description: '' }] }));
describe('read-only Display split controls', () => {
  it.each(['display', 'view'])('formats every inspection unit in the %s without changing SAP codes', location => {
    const record = { ...rows[0], values: ['A', 'R', '', null].map((valuation, index) => ({
      ...rows[0].values[0], number: String(index + 1), valuation: valuation as string,
    })) };
    const original = structuredClone(record);
    render(location === 'display' ? <CalibrationDisplayCharacteristics rows={[record]} /> : <CalibrationCharacteristics rows={[record]} readOnly />);
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(screen.getByText('A Accepted (OK)', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('R Rejected (not OK)', { exact: true })).toBeInTheDocument();
    expect(screen.getAllByText('Not valuated', { exact: true })).toHaveLength(2);
    expect(record).toEqual(original);
  });
  it('leaves editable recording valuation codes unchanged', () => {
    render(<CalibrationCharacteristics rows={[rows[0]]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(screen.getByText('A', { exact: true })).toBeInTheDocument();
    expect(screen.queryByText('A Accepted (OK)', { exact: true })).toBeNull();
  });
  it.each([true, false])('formats only read-only popup measurements (readOnly=%s)', readOnly => {
    const record = { ...rows[0], values: [
      { ...rows[0].values[0], number: '1', measuredValue: '4.400', originalValue: '4.400' },
      { ...rows[0].values[0], number: '2', measuredValue: '3.980', originalValue: '3.980' },
    ] };
    render(<CalibrationCharacteristics rows={[record]} readOnly={readOnly} />);
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(screen.getByLabelText('Measured Value 10 1')).toHaveValue(readOnly ? '4.40' : '4.400');
    expect(screen.getByLabelText('Measured Value 10 2')).toHaveValue(readOnly ? '3.98' : '3.980');
    expect(record.values[0].measuredValue).toBe('4.400');
    expect(screen.getByText('4.400', { exact: true })).toBeInTheDocument();
  });
  it.each([
    ['4.40', '4.40'], ['3.98765', '3.99'], ['4.40123', '4.40'],
    ['1234.5678', '1234.57'], ['1.005', '1.01'], ['-3.987', '-3.99'],
    ['0', '0'], ['', ''], ['—', '—'], ['1e-7', '0'],
  ])('limits displayed %s to at most two decimal places', (value, expected) => {
    expect(formatMeasuredValue(value)).toBe(expected);
  });
  it('rounds split values without changing the loaded SAP record', () => {
    const record = { ...rows[0], values: [{ ...rows[0].values[0], measuredValue: '3.98765' }] };
    render(<CalibrationDisplayCharacteristics rows={[record]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(within(screen.getByRole('table', { name: 'Split values 10' })).getByText('3.99')).toBeInTheDocument();
    expect(record.values[0].measuredValue).toBe('3.98765');
  });
  it('starts collapsed, shows only one characteristic and closes without editing values', () => {
    render(<CalibrationDisplayCharacteristics rows={rows} />);
    expect(screen.queryByRole('table', { name: /Split values/ })).toBeNull();
    fireEvent.click(within(screen.getByRole('row', { name: /Pressure 10/ })).getByRole('button', { name: 'Split' }));
    expect(within(screen.getByRole('table', { name: 'Split values 10' })).getAllByText('0')).toHaveLength(2);
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(within(screen.getByRole('row', { name: /Pressure 20/ })).getByRole('button', { name: 'Split' }));
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
    expect(screen.getByRole('table', { name: 'Split values 20' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/ }));
    expect(screen.queryByRole('table', { name: /Split values/ })).toBeNull();
  });
  it('uses full-precision inclusive SAP limits for symbols and preserves codes without limits', () => {
    const record = { ...rows[0], values: [
      { number: '1', unit: 'UP', measuredValue: '4.020', originalValue: '4.020', valuation: 'R', description: 'Upwards', lowerLimit: '3.96', upperLimit: '4.02' },
      { number: '2', unit: 'DOWN', measuredValue: '4.0201', originalValue: '4.0201', valuation: 'A', description: 'Downwards', lowerLimit: '3.96', upperLimit: '4.02' },
      { number: '3', unit: 'UP', measuredValue: '4.02', originalValue: '', valuation: 'UNKNOWN', description: '' },
    ] };
    render(<CalibrationDisplayCharacteristics rows={[record]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    const table = within(screen.getByRole('table', { name: 'Split values 10' }));
    expect(table.getByRole('img', { name: 'Within tolerance' })).toBeInTheDocument();
    expect(table.getByRole('img', { name: 'Outside tolerance' })).toBeInTheDocument();
    expect(table.getByText('UNKNOWN')).toBeInTheDocument();
    expect(record.values[0].valuation).toBe('R');
    expect(record.values[1].measuredValue).toBe('4.0201');
    expect(table.queryByRole('textbox')).toBeNull();
  });
  it('shows SAP empty-unit results only when Split is opened', () => {
    render(<CalibrationDisplayCharacteristics rows={[{ ...rows[0], values: [] }]} />);
    expect(screen.queryByText('No recorded split values.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(screen.getByText('No recorded split values.')).toBeInTheDocument();
  });
});
