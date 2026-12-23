import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CalibrationDisplayCharacteristics } from '@/components/calibration/CalibrationDisplayCharacteristics';
import type { InspectionCharacteristic } from '@/components/calibration/calibrationRecordingData';
afterEach(cleanup);
const rows: InspectionCharacteristic[] = ['10', '20'].map(number => ({ number, characteristics: `Pressure ${number}`, specifications: '4 ± 0.04', inspect: '2', inspected: '2', values: [{ number: 'UP', unit: 'UP', measuredValue: '0', originalValue: '0', valuation: 'A', description: '' }] }));
describe('read-only Display split controls', () => {
  it('starts collapsed, shows only one characteristic and closes without editing values', () => {
    render(<CalibrationDisplayCharacteristics rows={rows} />);
    expect(screen.queryByRole('table', { name: /Split values/ })).toBeNull();
    fireEvent.click(within(screen.getByRole('row', { name: /Pressure 10/ })).getByRole('button', { name: 'Split' }));
    expect(within(screen.getByRole('table', { name: 'Split values 10' })).getByText('0')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(within(screen.getByRole('row', { name: /Pressure 20/ })).getByRole('button', { name: 'Split' }));
    expect(screen.queryByRole('table', { name: 'Split values 10' })).toBeNull();
    expect(screen.getByRole('table', { name: 'Split values 20' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/ }));
    expect(screen.queryByRole('table', { name: /Split values/ })).toBeNull();
  });
  it('shows SAP empty-unit results only when Split is opened', () => {
    render(<CalibrationDisplayCharacteristics rows={[{ ...rows[0], values: [] }]} />);
    expect(screen.queryByText('No recorded split values.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Split$/ }));
    expect(screen.getByText('No recorded split values.')).toBeInTheDocument();
  });
});
