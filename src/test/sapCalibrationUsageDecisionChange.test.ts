import { beforeEach, expect, it, vi } from 'vitest';
import response from './fixtures/usageDecisionChange.json';
import { buildUsageChangeSubmitPayload, parseUsageChangeSubmit, submitUsageChange, buildUsageChangeDetailPayload, fetchUsageChangeDetail, missingUsageChangeConfigs, parseUsageChangeDetail, selectUsageChangeConfig, USAGE_CHANGE_CONFIG, USAGE_CHANGE_ENDPOINT } from '@/lib/sapCalibrationUsageDecisionChange';
import type { SapApiConfig } from '@/lib/sapConfig';
const sap = vi.hoisted(() => ({ call: vi.fn(), hydrate: vi.fn().mockResolvedValue([]), system: 'QAS', configs: [] as SapApiConfig[] }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: sap.hydrate, fetchMiddlewareSettings: sap.hydrate, getActiveSapSystem: () => sap.system, loadSapConfigs: () => sap.configs }));
beforeEach(() => { sap.call.mockReset(); sap.hydrate.mockReset().mockResolvedValue([]); sap.system = 'QAS'; sap.configs = []; });
it('maps all supplied fields and options without substituting the current completion date', () => {
  const mapped = parseUsageChangeDetail(response, response.INSPLOT);
  expect(mapped.detail).toEqual({ inspectionLot: '140000000039', orderNo: '240000000047', equipmentNo: '100000136', equipmentDescription: 'BOILERFLUE GASDRAFT PRESSURE TRANSMITTER', plant: '3750', lotStatus: 'UD ICCO', udCode: 'A', udCodeText: 'Can be used', completionDate: '2026-12-29', valuation: 'A Accepted (OK)', valuationCode: 'A', apiCompletionDate: '2026-12-31', udDone: 'X', endDate: '2027-12-01', udCodeGroup: '14', qualityScore: '100', followupAction: 'QM_PM', followupActionText: 'Update Maintenance Data' });
  expect(mapped.codes).toEqual([{ code: 'A', text: 'Can be used', valuation: 'A', valuationLabel: 'A Accepted (OK)' }, { code: 'R1', text: 'Adjustment required', valuation: 'R', valuationLabel: 'R Rejected (not OK)' }, { code: 'R2', text: 'Cannot be used', valuation: 'R', valuationLabel: 'R Rejected (not OK)' }]);
  expect(response.UD_MADE_DATE).toBe('2026-12-29');
});
it('accepts JSON, bounded envelopes and case-insensitive fields', () => {
  const lower = Object.fromEntries(Object.entries(response).map(([key, value]) => [key.toLowerCase(), value]));
  expect(parseUsageChangeDetail(JSON.stringify({ DATA: { D: [lower] } }), response.INSPLOT)).toEqual(parseUsageChangeDetail(response, response.INSPLOT));
});
it('builds only DETAIL and preserves leading-zero identifiers', () => {
  expect(buildUsageChangeDetailPayload(' 0014000000039 ')).toEqual({ DETAIL: { INSPLOT: '0014000000039' } });
  expect(() => buildUsageChangeDetailPayload(' ')).toThrow('Inspection Lot is required.');
});
it('uses a configured POST endpoint regardless of its name and sends one request', async () => {
  sap.configs = [{ ...USAGE_CHANGE_CONFIG, id: 'configured', name: 'Fetch User Decision API In Change', system: 'QAS' }];
  sap.call.mockResolvedValue({ status: 200, body: response });
  await fetchUsageChangeDetail(response.INSPLOT);
  expect(sap.call).toHaveBeenCalledTimes(1);
  expect(sap.call).toHaveBeenCalledWith(sap.configs[0], { DETAIL: { INSPLOT: response.INSPLOT } });
  expect(sap.configs[0]).toMatchObject({ endpointPath: USAGE_CHANGE_ENDPOINT, method: 'POST' });
});
it('preserves saved configurations and adds only missing defaults', () => {
  const existing = { ...USAGE_CHANGE_CONFIG, name: 'My configured read', system: 'QAS' };
  expect(missingUsageChangeConfigs([existing])).toEqual([]);
  expect(existing.name).toBe('My configured read');
  expect(missingUsageChangeConfigs([])).toEqual([USAGE_CHANGE_CONFIG]);
  expect(JSON.parse(USAGE_CHANGE_CONFIG.bodyTemplate)).toEqual({ DETAIL: { INSPLOT: '' } });
});
it('prefers the active scoped connection and rejects wrong environments, inactivity and duplicates', () => {
  const qas = { ...USAGE_CHANGE_CONFIG, system: 'QAS' };
  expect(selectUsageChangeConfig([{ ...qas, system: 'DEV' }, { ...qas, system: undefined }, qas], 'QAS')).toBe(qas);
  expect(() => selectUsageChangeConfig([{ ...qas, system: 'DEV' }], 'QAS')).toThrow('No active');
  expect(() => selectUsageChangeConfig([{ ...qas, status: 'Inactive' }], 'QAS')).toThrow('No active');
  expect(() => selectUsageChangeConfig([qas, { ...qas, id: 'duplicate' }], 'QAS')).toThrow('Multiple active');
});
it.each([
  ['bad json', 'JSON'],
  [{}, 'identity'],
  [{ ...response, INSPLOT: 'different' }, 'different inspection lot'],
  [{ ...response, EQKTX: {} }, 'field value'],
  [{ ...response, UD_CODES: {} }, 'code list'],
  [{ ...response, UD_CODES: [{}] }, 'without a code'],
  [{ ...response, UD_CODES: [response.UD_CODES[0], response.UD_CODES[0]] }, 'duplicate'],
  [{ STATUS_CODE: 400, INFO: 'SAP denied access' }, 'SAP denied access'],
  [{ SUCCESS: false, MSGTXT: 'Not permitted' }, 'Not permitted'],
])('rejects invalid or refused replies without inventing data', (body, message) => {
  expect(() => parseUsageChangeDetail(body, response.INSPLOT)).toThrow(message);
});
it('keeps legitimate no-data replies unloaded', () => {
  expect(parseUsageChangeDetail({ STATUS_CODE: 101, INFO: 'No decision found' }, response.INSPLOT)).toEqual({ detail: null, codes: [], info: 'No decision found' });
});
it('blocks missing input before hydration or transport', async () => {
  await expect(fetchUsageChangeDetail(' ')).rejects.toThrow('Inspection Lot');
  expect(sap.call).not.toHaveBeenCalled(); expect(sap.hydrate).not.toHaveBeenCalled();
});
it('rejects HTTP failure and environment changes before or after forwarding', async () => {
  sap.call.mockResolvedValue({ status: 503, body: '' });
  await expect(fetchUsageChangeDetail(response.INSPLOT)).rejects.toThrow('HTTP 503');
  sap.call.mockClear(); sap.hydrate.mockImplementationOnce(async () => { sap.system = 'DEV'; return []; });
  await expect(fetchUsageChangeDetail(response.INSPLOT, 'QAS')).rejects.toThrow('environment changed');
  expect(sap.call).not.toHaveBeenCalled();
  sap.system = 'QAS'; sap.call.mockImplementation(async () => { sap.system = 'DEV'; return { status: 200, body: response }; });
  await expect(fetchUsageChangeDetail(response.INSPLOT, 'QAS')).rejects.toThrow('environment changed');
});

const submitReply = { NUMBER: '200', MSG: 'UD changed from A to R1 successfully', UD_BY: 'SARVIINFO4', UD_DATE: '2027-01-01', UD_TIME: '12:05:37', UD_CODE: 'R1', VALUATION_CODE: 'R', VALUATION_TEXT: 'Rejected', VALUATION_LABEL: 'R Rejected (not OK)', STATUS_CODE: 200, INFO: 'UD changed from A to R1 successfully' };
it('builds exact dynamic SUBMIT and validates blanks before transport', async () => {
  expect(buildUsageChangeSubmitPayload(' 0014000000039 ', ' R1 ')).toEqual({ SUBMIT: { INSPLOT: '0014000000039', UD_CODE: 'R1' } });
  await expect(submitUsageChange('', 'R1')).rejects.toThrow('Inspection Lot');
  await expect(submitUsageChange('140000000039', '')).rejects.toThrow('UD Code');
  expect(sap.call).not.toHaveBeenCalled(); expect(sap.hydrate).not.toHaveBeenCalled();
});
it('maps supplied response metadata and chooses one actual SAP message', () => {
  expect(parseUsageChangeSubmit(JSON.stringify({ DATA: { D: [submitReply] } }), '140000000039', 'R1')).toEqual({ message: submitReply.MSG, udCode: 'R1', user: 'SARVIINFO4', date: '2027-01-01', time: '12:05:37', valuationCode: 'R', valuationText: 'Rejected', valuationLabel: 'R Rejected (not OK)' });
  expect(parseUsageChangeSubmit({ ...submitReply, MSG: '', INFO: 'Actual fallback' }, '140000000039', 'R1').message).toBe('Actual fallback');
});
it.each([
  [{ ...submitReply, STATUS_CODE: 400, MSG: 'Not allowed' }, 'Not allowed'],
  [{ ...submitReply, STATUS_CODE: undefined }, submitReply.MSG],
  [{ ...submitReply, SUCCESS: false }, submitReply.MSG],
  [{ ...submitReply, STATUS: 'ERROR' }, submitReply.MSG],
  [{ ...submitReply, UD_CODE: 'A' }, 'different usage decision code'],
  [{ ...submitReply, INSPLOT: 'different' }, 'different inspection lot'],
  ['invalid JSON', 'invalid'], [{}, 'did not confirm'],
])('rejects unconfirmed or mismatched results', (reply, message) => {
  expect(() => parseUsageChangeSubmit(reply, '140000000039', 'R1')).toThrow(message);
});
it('separates DETAIL and SUBMIT settings without names or template sample leakage', async () => {
  const detail = { ...USAGE_CHANGE_CONFIG, system: 'QAS' };
  const submit = { ...detail, id: 'submit', name: 'Change UserDecision', bodyTemplate: JSON.stringify({ SUBMIT: { INSPLOT: 'old', UD_CODE: 'old' } }) };
  sap.configs = [detail, submit]; sap.call.mockResolvedValue({ status: 200, body: submitReply });
  expect(selectUsageChangeConfig(sap.configs, 'QAS')).toBe(detail);
  await submitUsageChange('140000000039', 'R1');
  expect(sap.call).toHaveBeenCalledExactlyOnceWith(submit, { SUBMIT: { INSPLOT: '140000000039', UD_CODE: 'R1' } });
  expect(() => selectUsageChangeConfig([detail, { ...submit, status: 'Inactive' }], 'QAS', 'SUBMIT')).toThrow('No active');
  expect(() => selectUsageChangeConfig([detail, submit, { ...submit, id: 'duplicate' }], 'QAS', 'SUBMIT')).toThrow('Multiple active');
});
it('reuses the sole existing shared endpoint config for SUBMIT', async () => {
  sap.configs = [{ ...USAGE_CHANGE_CONFIG, system: 'QAS' }]; sap.call.mockResolvedValue({ status: 200, body: submitReply });
  await submitUsageChange('140000000039', 'R1');
  expect(sap.call).toHaveBeenCalledExactlyOnceWith(sap.configs[0], { SUBMIT: { INSPLOT: '140000000039', UD_CODE: 'R1' } });
});
it('preserves HTTP SAP error messages and never retries failed writes', async () => {
  sap.call.mockResolvedValue({ status: 500, body: { MSG: 'SAP locked the lot' } });
  await expect(submitUsageChange('140000000039', 'R1')).rejects.toThrow('SAP locked the lot');
  expect(sap.call).toHaveBeenCalledTimes(1);
  sap.call.mockReset().mockRejectedValue(new Error('Connection lost'));
  await expect(submitUsageChange('140000000039', 'R1')).rejects.toThrow('Connection lost');
  expect(sap.call).toHaveBeenCalledTimes(1);
});
it('blocks environment changes before sending and treats post-write changes as uncertain', async () => {
  sap.hydrate.mockImplementationOnce(async () => { sap.system = 'DEV'; return []; });
  await expect(submitUsageChange('140000000039', 'R1', 'QAS')).rejects.toThrow('environment changed');
  expect(sap.call).not.toHaveBeenCalled();
  sap.system = 'QAS'; sap.call.mockImplementation(async () => { sap.system = 'DEV'; return { status: 200, body: submitReply }; });
  await expect(submitUsageChange('140000000039', 'R1', 'QAS')).rejects.toThrow('Verify the decision');
  expect(sap.call).toHaveBeenCalledTimes(1);
});
