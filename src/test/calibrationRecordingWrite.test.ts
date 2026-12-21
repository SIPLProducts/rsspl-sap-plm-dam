import { describe, it, expect, vi, beforeEach } from 'vitest';
const sap = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}), getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [] }));
import { saveRecordingResults, submitRecordingLot } from '@/lib/sapCalibrationRecording';
const chars = [{ number: '10', characteristics: '', specifications: '', inspect: '', values: [{ number: '1', measuredValue: '4.02', originalValue: '', valuation: 'A', unit: 'UP', description: 'Upwards' }, { number: '2', measuredValue: '', originalValue: '', valuation: '', unit: 'DOWN', description: 'Downwards' }] }];
beforeEach(() => sap.call.mockReset());
describe('Results Recording writes', () => {
  it('Save sends RESVAL rows and needs STATUS_CODE 200', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: '200', MESSAGE: 'Results recording is successful' } });
    expect(await saveRecordingResults('140000000018', '0010', chars)).toBe('Results recording is successful');
    expect(sap.call.mock.calls[0][1]).toEqual({ INSPLOT: '140000000018', INSPOPER: '0010', RESVAL: [{ INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.02', RES_VALUAT: 'A', EXT_NO: 'UP', REMARK: 'Upwards' }] });
  });
  it('101 shows INFO as an error', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: '101', INFO: 'No result for characteristic 0020' } });
    await expect(submitRecordingLot('140000000018', '0010')).rejects.toThrow('No result for characteristic 0020');
    expect(sap.call.mock.calls[0][1]).toEqual({ INSPLOT: '140000000018', INSPOPER: '0010', INSPSTAT: 'C' });
  });
});

it('SAP rejection of an edited recorded value is surfaced without retrying', async () => {
  sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: 101, INFO: 'Completed inspection lot cannot be changed' } });
  await expect(saveRecordingResults('140000000027', '0010', chars)).rejects.toThrow('Completed inspection lot cannot be changed');
  expect(sap.call).toHaveBeenCalledTimes(1);
});
