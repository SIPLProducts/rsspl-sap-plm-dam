import { describe, expect, it } from 'vitest';
import { filterCalibrationLots, type CalibrationLot } from './calibrationRecordingData';

export const lotFixture: CalibrationLot = {
  plant: '3750', inspectionLot: '140000000014', lotCreatedDate: '2026-12-09',
  orderNo: '240000000021', orderDescription: 'Calibration of pressure transmitter',
  equipmentNo: '10000136', equipmentDescription: 'Pressure transmitter',
  testEquipment: 'Master gauge 487', lotStatus: 'REL', completionDate: '2026-12-09',
  udCode: '', valuation: '',
  characteristics: [{ number: '10', characteristics: 'Pressure_4MA', specifications: '3.96 .. 4.04 mA', inspect: '2',
    values: [{ number: '1', measuredValue: '4.02', originalValue: '4.02', valuation: 'Accepted', unit: 'UP', description: 'Upwards' }] }],
};
describe('calibration Filter Order', () => {
  it.each([
    ['plant', '3750'], ['inspection lot', '140000000014'], ['lot date', '2026-12-09'],
    ['order number', '240000000021'], ['order description', 'CALIBRATION OF PRESSURE'],
    ['equipment number', '10000136'], ['equipment description', 'pressure transmitter'],
    ['test equipment', 'gauge 487'], ['lot status', 'rel'],
  ])('filters by %s', (_, query) => {
    expect(filterCalibrationLots([lotFixture], query)).toEqual([lotFixture]);
    expect(filterCalibrationLots([lotFixture], 'no-match-' + query)).toEqual([]);
  });
});