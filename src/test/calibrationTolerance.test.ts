import { describe, expect, it, vi } from 'vitest';
import { inspectionToleranceResult, type InspectionValue } from '@/components/calibration/calibrationRecordingData';
const sap = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}), getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [] }));
import { buildRecordingSavePayload, fetchCharacteristicSplit } from '@/lib/sapCalibrationRecording';
const unit: InspectionValue = { number: '1', measuredValue: '4.02', originalValue: '4.00', valuation: 'A', unit: 'UP', description: 'Upwards', lowerLimit: '3.98', upperLimit: '4.02' };
describe('SAP characteristic tolerance valuation', () => {
  it.each(['3.98', '4.00', '4.02'])('accepts measured value %s within inclusive SAP limits', measuredValue => {
    expect(inspectionToleranceResult({ ...unit, measuredValue })).toBe(true);
  });
  it.each(['3.97', '4.03'])('rejects measured value %s outside SAP limits', measuredValue => {
    expect(inspectionToleranceResult({ ...unit, measuredValue })).toBe(false);
  });
  it('uses SAP bounds rather than equality with Original Value', () => {
    expect(inspectionToleranceResult({ ...unit, originalValue: '20' })).toBe(true);
  });
  it('skips two zero bounds', () => {
    expect(inspectionToleranceResult({ ...unit, measuredValue: '0', lowerLimit: '0', upperLimit: '0' })).toBeNull();
    expect(inspectionToleranceResult({ ...unit, measuredValue: '0.01', lowerLimit: '0', upperLimit: '0' })).toBeNull();
  });
  it('does not invent a result for blank, invalid or missing limits', () => {
    expect(inspectionToleranceResult({ ...unit, measuredValue: '' })).toBeNull();
    expect(inspectionToleranceResult({ ...unit, measuredValue: 'invalid' })).toBeNull();
    expect(inspectionToleranceResult({ ...unit, lowerLimit: '', upperLimit: '' })).toBeNull();
    expect(inspectionToleranceResult({ ...unit, lowerLimit: '5', upperLimit: '4' })).toBeNull();
  });
  it('supports a single SAP bound', () => {
    expect(inspectionToleranceResult({ ...unit, lowerLimit: undefined, measuredValue: '4.03' })).toBe(false);
    expect(inspectionToleranceResult({ ...unit, upperLimit: undefined, measuredValue: '3.97' })).toBe(false);
  });
  it('retains SPLIT limits without changing requests or saved valuation codes', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { INSPLOT: '140000000015', CHARNO: '10', LOWER_LIMIT: '3.98', UPPER_LIMIT: '4.02', UNITS: [{ NO: '1', MEASURED_VALUE: '4.03', ORIGINAL_VALUE: '4.00', VALUATION: 'A', INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards' }] } });
    const values = await fetchCharacteristicSplit('140000000015', '10');
    expect(sap.call.mock.calls[0][1]).toEqual({ SPLIT: { INSPLOT: '140000000015', CHARNO: '10' } });
    expect(values[0]).toMatchObject({ lowerLimit: '3.98', upperLimit: '4.02', valuation: 'A' });
    expect(inspectionToleranceResult(values[0])).toBe(false);
    expect(buildRecordingSavePayload('140000000015', '0010', [{ number: '10', characteristics: '', specifications: '', inspect: '', values }])).toEqual({ INSPLOT: '140000000015', INSPOPER: '0010', RESVAL: [{ INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.03', RES_VALUAT: 'A', EXT_NO: 'UP', REMARK: 'Upwards' }] });
  });
});
it('skips tolerance when both SAP limits are zero', () => {
  expect(inspectionToleranceResult({ number: '1', measuredValue: '3.96', originalValue: '', valuation: '', unit: 'UP', description: 'Upwards', lowerLimit: '0.00', upperLimit: '0' })).toBeNull();
});
