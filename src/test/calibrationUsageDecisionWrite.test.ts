import { describe, it, expect, vi, beforeEach } from 'vitest';
const sap = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: async () => [], fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}), getActiveSapSystem: () => 'QAS', loadSapConfigs: () => [] }));
import { saveUsageDecision, submitUsageDecision, UD_ENDPOINT } from '@/lib/sapCalibrationRecording';
beforeEach(() => sap.call.mockReset());
describe('Usage Decision writes', () => {
  it('Save sends SAVE with lot, UD code and ISO completion date', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { NUMBER: '200', MSG: 'UD A updated successfully' } });
    expect(await saveUsageDecision('140000000018', 'A', '2026-12-10')).toBe('UD A updated successfully');
    expect(sap.call.mock.calls[0][0]).toEqual(expect.objectContaining({ endpointPath: UD_ENDPOINT }));
    expect(sap.call.mock.calls[0][1]).toEqual({ SAVE: { INSPLOT: '140000000018', UD_CODE: 'A', COMPLETION_DATE: '2026-12-10' } });
  });
  it('Save needs a UD code', async () => {
    await expect(saveUsageDecision('140000000018', '', '2026-12-10')).rejects.toThrow('UD Code');
    expect(sap.call).not.toHaveBeenCalled();
  });
  it('Submit sends SUBMIT and fails without STATUS_CODE 200', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: '101', INFO: 'Not saved' } });
    await expect(submitUsageDecision('140000000018')).rejects.toThrow('Not saved');
    expect(sap.call.mock.calls[0][1]).toEqual({ SUBMIT: { INSPLOT: '140000000018' } });
  });
});

it.each(['006', '201', ''])('rejects UD Save NUMBER %s and returns SAP MSG without retry', async number => {
  sap.call.mockResolvedValue({ status: 200, body: { NUMBER: number, MSG: 'Usage decision is already made for this lot' } });
  await expect(saveUsageDecision('140000000024', 'A', '15-12-2026')).rejects.toThrow('Usage decision is already made for this lot');
  expect(sap.call).toHaveBeenCalledTimes(1);
});
