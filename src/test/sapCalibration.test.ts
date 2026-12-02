import { describe, it, expect } from 'vitest';
import { mapCalibrationResponse, calibrationTypeFor } from '@/lib/sapCalibration';

describe('calibration SAP mapping', () => {
  it('maps transmitter readings into seven columns and picks the type', () => {
    const r = mapCalibrationResponse(JSON.stringify({
      CERTIFICATE_HEADER: { CERTIFICATE_NO: 'HMESPL/CAL/DPT10006', DATE_OF_ISSUE: '2020-02-12', DATE_CALIBRATION: '0000-00-00', PLANT: '3750' },
      CALIBRATION_EQUIPMENT: { NOMENCLATURE: 'Pressure Transmitter', TAG_NO: '11HDK10CP101' },
      PRT_EQUIPMENT: [{ NOMENCLATURE: 'DMM', CERTIFICATE_NO: '508-EL/5' }],
      CALIBRATION_READINGS: [{ SERIAL_NO: 1, INPUT_VALUE: 0, INPUT_PRESSURE: -50, REQUIRED_VALUE: 4, OBSERVED_UP: 4.02, OBSERVED_DOWN: 3.97, ERROR_UP: -0.02, ERROR_DOWN: 0.03 }],
    }));
    expect(r.type).toBe('pressure-transmitter');
    expect(r.values.calDate).toBe('');
    expect(r.values.m0_cert).toBe('508-EL/5');
    expect(r.values.r0_1).toBe('-50');
    expect(r.values.r0_6).toBe('0.03');
  });
  it('identifies gauges', () => expect(calibrationTypeFor('Pressure Gauge')).toBe('pressure-gauge'));
  it('rejects empty replies', () => expect(() => mapCalibrationResponse('{}')).toThrow());
});
