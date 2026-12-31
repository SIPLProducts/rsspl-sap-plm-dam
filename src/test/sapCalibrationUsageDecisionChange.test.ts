import { beforeEach, expect, it, vi } from 'vitest';
import response from './fixtures/usageDecisionChange.json';
import { buildUsageChangeDetailPayload, fetchUsageChangeDetail, missingUsageChangeConfigs, parseUsageChangeDetail, selectUsageChangeConfig, USAGE_CHANGE_CONFIG, USAGE_CHANGE_ENDPOINT } from '@/lib/sapCalibrationUsageDecisionChange';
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
