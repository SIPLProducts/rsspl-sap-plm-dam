import { beforeEach, expect, it, vi } from 'vitest';
import { fetchRecordingChangeDetail, parseRecordingChangeDetail, selectRecordingChangeConfig, RECORDING_CHANGE_CONFIG, buildRecordingChangeSavePayload, parseRecordingChangeSaveResponse, saveRecordingChangeResults, selectRecordingChangeSaveConfig } from '@/lib/sapCalibrationRecordingChange';
const sap = vi.hoisted(() => ({ call: vi.fn(), hydrate: vi.fn().mockResolvedValue([]), system: 'QAS' }));
vi.mock('@/lib/sapConfig', () => ({ callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: sap.hydrate, fetchMiddlewareSettings: sap.hydrate, getActiveSapSystem: () => sap.system, loadSapConfigs: () => [] }));
const detail = () => ({ INSPLOT: '0042', INSPOPER: '0010', ACTIVITY: 'Calibration', EDITABLE: 'X', SUBMITTED: 'X', AUFTEXT: 'Order text',
  CHAR: [{ CHARNO: '10', LOCKED: 'X', STATUS: '5', RESULT: '4.010', ACCEPT: 'X', REJECT: '', EVALUATION: 'A', UNITS: [
    { NO: '2', MEASURED_VALUE: '3.98', ORIGINAL_VALUE: '3.90', VALUATION: 'A', INSP_UNIT_NO: 'DOWN', INSP_DESCRIPTION: 'Downwards' },
    { NO: '1', MEASURED_VALUE: '4.0100', ORIGINAL_VALUE: '4.01', VALUATION: 'A', INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards' },
  ] }], RESVAL: [{ INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.01', RES_VALUE: '4.010', RES_VALUAT: 'A' }, { INSPCHAR: '0010', RES_NO: '0002', ORIGINAL_INPUT: '3.98', RES_VALUE: '3.980', RES_VALUAT: 'A' }] });
beforeEach(() => { sap.call.mockReset(); sap.hydrate.mockClear(); sap.system = 'QAS'; });
it('accepts the supplied success shape without STATUS_CODE and retains all identities and precision', () => {
  const source = detail(); const original = structuredClone(source);
  const result = parseRecordingChangeDetail(source, '0042');
  expect(result.operation).toBe('0010'); expect(result.editable).toBe(true); expect(result.submitted).toBe(true);
  expect(result.lots[0].orderDescription).toBe('Order text');
  expect(result.characteristics[0]).toMatchObject({ locked: true, status: '5', result: '4.010', accept: true, reject: false, evaluation: 'A' });
  expect(result.characteristics[0].values.map(v => [v.number, v.measuredValue, v.originalValue])).toEqual([['2', '3.98', '3.90'], ['1', '4.0100', '4.01']]);
  expect(source).toEqual(original);
});
it('fills missing measured values and valuation from the matching RESVAL, never array order', () => {
  const source = detail(); delete source.CHAR[0].UNITS[0].MEASURED_VALUE; delete source.CHAR[0].UNITS[0].VALUATION;
  expect(parseRecordingChangeDetail(source, '0042').characteristics[0].values[0]).toMatchObject({ measuredValue: '3.98', valuation: 'A', unit: 'DOWN' });
});
it.each([
  ['duplicate results', (d: ReturnType<typeof detail>) => d.RESVAL.push(d.RESVAL[0])],
  ['duplicate units', (d: ReturnType<typeof detail>) => d.CHAR[0].UNITS.push(d.CHAR[0].UNITS[0])],
  ['duplicate characteristics', (d: ReturnType<typeof detail>) => d.CHAR.push(d.CHAR[0])],
  ['conflicting values', (d: ReturnType<typeof detail>) => { d.RESVAL[0].ORIGINAL_INPUT = '9'; }],
  ['conflicting valuation', (d: ReturnType<typeof detail>) => { d.RESVAL[0].RES_VALUAT = 'R'; }],
  ['unmatched result', (d: ReturnType<typeof detail>) => { d.RESVAL[0].RES_NO = '0003'; }],
  ['missing result ID', (d: ReturnType<typeof detail>) => { d.CHAR[0].UNITS[0].NO = ''; }],
])('rejects %s', (_name, change) => { const d = detail(); change(d); expect(() => parseRecordingChangeDetail(d, '0042')).toThrow(); });
it.each([101, 400, 500])('shows INFO for STATUS_CODE=%s', code => {
  expect(() => parseRecordingChangeDetail({ STATUS_CODE: code, INFO: 'SAP exact error' }, '0042')).toThrow('SAP exact error');
});
it('requires the selected lot and returns a view-only lot when EDITABLE is blank', () => {
  expect(() => parseRecordingChangeDetail(detail(), '42')).toThrow('selected inspection lot');
  const d = detail(); d.EDITABLE = ''; expect(parseRecordingChangeDetail(d, '0042').editable).toBe(false);
});
it('selects the scoped GET API rather than another action or environment', () => {
  const c = { ...RECORDING_CHANGE_CONFIG, system: 'QAS' };
  expect(selectRecordingChangeConfig([{ ...c, bodyTemplate: '{"SUBMIT":{}}' }, { ...c, system: 'PRD' }, c], 'QAS')).toBe(c);
  expect(selectRecordingChangeConfig([{ ...c, system: undefined }, c], 'QAS')).toBe(c);
});
it.each(['inactive', 'ambiguous', 'wrong environment'])('rejects %s settings', kind => {
  const c = { ...RECORDING_CHANGE_CONFIG, system: 'QAS' };
  const configs = kind === 'inactive' ? [{ ...c, status: 'Inactive' as const }] : kind === 'ambiguous' ? [c, { ...c, id: 'other' }] : [{ ...c, system: 'PRD' }];
  expect(() => selectRecordingChangeConfig(configs, 'QAS')).toThrow();
});
it('hydrates settings, sends exactly one Change GET POST, and trims without losing leading zeros', async () => {
  sap.call.mockResolvedValue({ status: 200, body: detail() });
  await fetchRecordingChangeDetail(' 0042 ', 'QAS');
  expect(sap.hydrate).toHaveBeenCalledTimes(3); expect(sap.call).toHaveBeenCalledTimes(1);
  expect(sap.call.mock.calls[0][0]).toMatchObject({ method: 'POST', endpointPath: '/dam_cal/results_change/rrc?sap-client=300' });
  expect(sap.call.mock.calls[0][1]).toEqual({ GET: { INSPLOT: '0042' } });
});
it('validates blanks before settings or SAP and preserves HTTP SAP messages', async () => {
  await expect(fetchRecordingChangeDetail(' ')).rejects.toThrow('Inspection Lot is required.'); expect(sap.hydrate).not.toHaveBeenCalled();
  sap.call.mockResolvedValue({ status: 503, body: { INFO: 'SAP service unavailable' } });
  await expect(fetchRecordingChangeDetail('0042')).rejects.toThrow('SAP service unavailable'); expect(sap.call).toHaveBeenCalledTimes(1);
});

it('does not reuse a Save or Submit-only API for a fetch', () => {
  expect(() => selectRecordingChangeConfig([{ ...RECORDING_CHANGE_CONFIG, bodyTemplate: '{"SUBMIT":{}}' }], 'QAS')).toThrow('No active');
});

const saveRows = () => { const d = detail(); d.CHAR[0].LOCKED = ''; return parseRecordingChangeDetail(d, '0042').characteristics; };
it('sends the supplied two-row Change contract using current values and dynamic identities only', () => {
  const rows = saveRows(); const baseline = structuredClone(rows);
  expect(buildRecordingChangeSavePayload('140000000036', '0010', rows, { '10:1': '4.02', '10:2': '3.99' }, true)).toEqual({
    INSPLOT: '140000000036', INSPOPER: '0010', RESVAL: [
      { INSPCHAR: '0010', RES_NO: '0002', ORIGINAL_INPUT: '3.99', RES_VALUE: '3.99' },
      { INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.02', RES_VALUE: '4.02' },
    ],
  });
  expect(rows).toEqual(baseline);
});
it('sends only changed results with entered precision', () => {
  expect(buildRecordingChangeSavePayload('0042', '0020', saveRows(), { '10:1': '4.020000' }, true).RESVAL).toEqual([
    { INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.020000', RES_VALUE: '4.020000' },
  ]);
});
it.each(['blank', 'locked', 'readonly', 'operation', 'duplicate', 'unknown', 'unchanged'])('blocks invalid Save: %s', kind => {
  const rows = saveRows();
  if (kind === 'locked') rows[0].locked = true;
  if (kind === 'duplicate') rows[0].values.push(rows[0].values[0]);
  const drafts = kind === 'unknown' ? { '99:1': '4.02' } : kind === 'unchanged' ? {} : { '10:1': kind === 'blank' ? '' : '4.02' };
  expect(() => buildRecordingChangeSavePayload('0042', kind === 'operation' ? '' : '0010', rows, drafts, kind !== 'readonly')).toThrow();
});
it('accepts STATUS_CODE 200 with the supplied blank RESPONSE, not its empty metadata', () => {
  expect(parseRecordingChangeSaveResponse({ STATUS_CODE: 200, INFO: 'Results recording is successful', RESPONSE: { PRUEFLOS: 0, ENSTEHDAT: '0000-00-00', MATNR: '' } })).toBe('Results recording is successful');
});
it.each([101, 400, 500, undefined])('rejects unconfirmed Save status %s and preserves INFO', code => {
  expect(() => parseRecordingChangeSaveResponse({ STATUS_CODE: code, INFO: 'SAP Save refused' })).toThrow('SAP Save refused');
});
it('selects Save by RESVAL rather than name and keeps fetch separate', () => {
  const fetch = { ...RECORDING_CHANGE_CONFIG, system: 'QAS' };
  const save = { ...fetch, id: 'save', name: 'User named connection', bodyTemplate: '{"INSPLOT":"sample","INSPOPER":"0010","RESVAL":[]}' };
  expect(selectRecordingChangeSaveConfig([fetch, save], 'QAS')).toBe(save);
  expect(selectRecordingChangeConfig([fetch, save], 'QAS')).toBe(fetch);
  expect(selectRecordingChangeSaveConfig([fetch], 'QAS')).toBe(fetch);
  expect(() => selectRecordingChangeSaveConfig([fetch, { ...save, status: 'Inactive' }], 'QAS')).toThrow();
  expect(() => selectRecordingChangeSaveConfig([fetch, save, { ...save, id: 'duplicate' }], 'QAS')).toThrow();
  expect(() => selectRecordingChangeSaveConfig([fetch, { ...save, system: 'PRD' }], 'QAS')).toThrow();
});
it('makes one Save attempt and sends the exact body unchanged', async () => {
  const payload = buildRecordingChangeSavePayload('0042', '0010', saveRows(), { '10:1': '4.02' }, true);
  sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: 200, INFO: 'Exact SAP Save success' } });
  expect(await saveRecordingChangeResults(payload, 'QAS')).toBe('Exact SAP Save success');
  expect(sap.call).toHaveBeenCalledTimes(1); expect(sap.call.mock.calls[0][1]).toEqual(payload);
  sap.call.mockReset().mockRejectedValue(new Error('Reply lost'));
  await expect(saveRecordingChangeResults(payload, 'QAS')).rejects.toThrow('Reply lost');
  expect(sap.call).toHaveBeenCalledTimes(1);
});
it('preserves HTTP errors and prevents writes after environment changes', async () => {
  const payload = buildRecordingChangeSavePayload('0042', '0010', saveRows(), { '10:1': '4.02' }, true);
  sap.call.mockResolvedValue({ status: 503, body: { INFO: 'SAP unavailable' } });
  await expect(saveRecordingChangeResults(payload, 'QAS')).rejects.toThrow('SAP unavailable');
  sap.call.mockClear(); sap.system = 'PRD';
  await expect(saveRecordingChangeResults(payload, 'QAS')).rejects.toThrow('environment changed');
  expect(sap.call).not.toHaveBeenCalled();
});
