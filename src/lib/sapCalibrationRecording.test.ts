import { beforeEach, describe, it, expect, vi } from 'vitest';
const sap = vi.hoisted(() => ({ configs: [] as any[], system: 'QAS', call: vi.fn(), hydrate: vi.fn() }));
vi.mock('@/lib/sapConfig', () => ({
  callSapViaProxy: sap.call, fetchSapConfigs: sap.hydrate, fetchSapSystems: async () => [], fetchMiddlewareSettings: async () => ({}),
  getActiveSapSystem: () => sap.system, loadSapConfigs: () => sap.configs,
}));
import { buildCalibrationListPayload, buildRecordingSavePayload, CALIBRATION_RECORDING_CONFIGS, fetchInspectionLots, fetchRecordingLots, fetchLotCharacteristics, fetchUsageDecisionDetail, fetchTestEquipment, fetchCharacteristicSplit, missingCalibrationRecordingConfigs, parseLotList, parseCharacteristics, parseUdDetail, selectCalibrationRecordingConfig, RR_ENDPOINT, UD_ENDPOINT } from './sapCalibrationRecording';
const lot = '140000000017';
const rr = { INSPLOT: lot, INSPOPER: '0010', CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure_4 MA', SPECIFICATIONS: '3.96 .. 4.04 mA', INSPECT: '2' }], RESVAL: [] };
beforeEach(() => { sap.configs = []; sap.system = 'QAS'; sap.call.mockReset(); sap.hydrate.mockReset(); });
describe('QA32 documented SAP contracts', () => {
  it('Split sends SPLIT with lot and Char No and maps UNITS', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { INSPLOT: '140000000018', INSPOPER: '0010', CHARNO: '10', UNITS: [{ NO: '1', MEASURED_VALUE: '', ORIGINAL_VALUE: '', VALUATION: '', INSP_UNIT_NO: 'UP', INSP_DESCRIPTION: 'Upwards' }, { NO: '2', MEASURED_VALUE: '', ORIGINAL_VALUE: '', VALUATION: '', INSP_UNIT_NO: 'DOWN', INSP_DESCRIPTION: 'Downwards' }] } });
    expect(await fetchCharacteristicSplit('140000000018', '10')).toEqual([{ number: '1', measuredValue: '', originalValue: '', valuation: '', unit: 'UP', description: 'Upwards' }, { number: '2', measuredValue: '', originalValue: '', valuation: '', unit: 'DOWN', description: 'Downwards' }]);
    expect(sap.call).toHaveBeenCalledWith(expect.objectContaining({ endpointPath: RR_ENDPOINT, method: 'POST' }), { SPLIT: { INSPLOT: '140000000018', CHARNO: '10' } });
  });
  it('Split rejects a reply for another lot', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { INSPLOT: '140000000099', CHARNO: '10', UNITS: [] } });
    await expect(fetchCharacteristicSplit('140000000018', '10')).rejects.toThrow('different inspection lot');
  });
  it('requests selected-lot equipment and maps the supplied ITEMS without inventing a unit', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: '200', INSPLOT: 140000000017, AUFNR: '240000000025', ITEMS: [{ CAT: 'E', PRT: '100000112', QUANTITY: '1.000', UNIT: '', DESCRIPTION: 'Digital Low Pressure Gauge' }, { CAT: 'E', PRT: '100000111', QUANTITY: '1.000', UNIT: '', DESCRIPTION: 'Digital Multi Meter' }] } });
    expect(await fetchTestEquipment(lot, '0010')).toEqual([{ category: 'E', equipmentNo: '100000112', quantity: '1.000', unit: '', description: 'Digital Low Pressure Gauge' }, { category: 'E', equipmentNo: '100000111', quantity: '1.000', unit: '', description: 'Digital Multi Meter' }]);
    expect(sap.call).toHaveBeenCalledWith(expect.objectContaining({ endpointPath: RR_ENDPOINT, method: 'POST' }), { TEST_EQUIPMENT: { INSPLOT: lot, INSPOPER: '0010' } });
  });
  it('uses caller values rather than sample identifiers', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { INSPLOT: '140000000099', ITEMS: [] } });
    expect(await fetchTestEquipment('140000000099', '0020')).toEqual([]);
    expect(sap.call).toHaveBeenCalledWith(expect.anything(), { TEST_EQUIPMENT: { INSPLOT: '140000000099', INSPOPER: '0020' } });
  });
  it('rejects equipment returned for another lot', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { INSPLOT: '140000000099', ITEMS: [] } });
    await expect(fetchTestEquipment(lot, '0010')).rejects.toThrow('different inspection lot');
  });
  it('shows SAP business errors instead of an empty equipment result', async () => {
    sap.call.mockResolvedValue({ status: 200, body: { STATUS_CODE: '400', INFO: 'Test equipment lookup refused' } });
    await expect(fetchTestEquipment(lot, '0010')).rejects.toThrow('Test equipment lookup refused');
  });
  it('sends LIST dates as YYYY-MM-DD while retaining blanks and the typed plant', () => {
    expect(buildCalibrationListPayload({ plant: ' 3750 ', fromDate: '01-01-2026', toDate: '08-12-2026' })).toEqual({ LIST: { PLANT: '3750', FROM_DATE: '2026-01-01', TO_DATE: '2026-12-08' } });
    expect(buildCalibrationListPayload({ plant: '3750', fromDate: '', toDate: '' })).toEqual({ LIST: { PLANT: '3750', FROM_DATE: '', TO_DATE: '' } });
    expect(() => buildCalibrationListPayload({ plant: '3750', fromDate: '31-02-2026', toDate: '' })).toThrow('valid date');
  });
  it('maps all six supplied LIST values without manufacturing missing fields', () => {
    const l = parseLotList([{ WERKS: '3750', PRUEFLOS: 140000000006, STATUS: 'INSP RREC', AUFNR: '240000000010', EQUNR: '100000056', EQKTX: 'Pressure Gauge' }]);
    expect(l[0]).toMatchObject({ plant: '3750', inspectionLot: '140000000006', lotStatus: 'INSP RREC', orderNo: '240000000010', equipmentNo: '100000056', equipmentDescription: 'Pressure Gauge', lotCreatedDate: '', orderDescription: '', testEquipment: '' });
    expect(parseLotList('[]')).toEqual([]);
    expect(parseLotList('')).toEqual([]);
  });
  it('maps the supplied characteristics exactly', () => {
    expect(parseCharacteristics(rr)).toEqual([{ number: '10', characteristics: 'Pressure_4 MA', specifications: '3.96 .. 4.04 mA', inspect: '2', inspected: '', values: [] }]);
  });
  it('maps INSPECTED as response-only text, including zero', () => {
    const result = parseCharacteristics({ ...rr, CHAR: rr.CHAR.map(c => ({ ...c, INSPECTED: 0 })) });
    expect(result[0]).toMatchObject({ inspect: '2', inspected: '0', values: [] });
  });
  it('maps SAP detail dates, completion indicator and available codes without choosing one', () => {
    expect(parseUdDetail({ INSPLOT: lot, COMPLETION_DATE: '2026-12-07', SYSTEM_DATE: '2026-12-08', UD_DONE: 'X', UD_CODES: [{ CODE: 'A', TEXT: 'Accepted', VALUATION: 'A' }] })).toMatchObject({ completionDate: '2026-12-07', systemDate: '2026-12-08', udDone: 'X', udCode: '', codes: [{ code: 'A', text: 'Accepted', valuation: 'A' }] });
  });
  it('surfaces empty details and SAP business errors', () => {
    expect(() => parseUdDetail([])).toThrow('No inspection lot');
    expect(() => parseCharacteristics({ INSPLOT: lot })).toThrow('characteristics');
    expect(() => parseLotList({ STATUS: 'FALSE', MESSAGE: 'Not authorized' })).toThrow('Not authorized');
  });
  it('does not choose a different environment or bypass an inactive config', () => {
    const base = CALIBRATION_RECORDING_CONFIGS[0];
    expect(() => selectCalibrationRecordingConfig([{ ...base, system: 'PRD' }], RR_ENDPOINT, 'QAS')).toThrow('selected SAP environment');
    expect(() => selectCalibrationRecordingConfig([{ ...base, system: 'QAS', status: 'Inactive' }], RR_ENDPOINT, 'QAS')).toThrow('selected SAP environment');
    expect(missingCalibrationRecordingConfigs(CALIBRATION_RECORDING_CONFIGS)).toEqual([]);
  });
  it('hydrates before selecting and makes only one LIST POST with screen values', async () => {
    sap.hydrate.mockImplementation(async () => { sap.configs = [{ ...CALIBRATION_RECORDING_CONFIGS[1], id: 'saved-qas', system: 'QAS' }]; });
    sap.call.mockResolvedValue({ status: 200, body: '[]' });
    await fetchInspectionLots({ plant: '3750', fromDate: '01-01-2026', toDate: '08-12-2026' });
    expect(sap.call).toHaveBeenCalledTimes(1);
    expect(sap.call).toHaveBeenCalledWith(expect.objectContaining({ id: 'saved-qas', endpointPath: UD_ENDPOINT }), { LIST: { PLANT: '3750', FROM_DATE: '01-01-2026', TO_DATE: '08-12-2026' } });
  });
  it('maps the updated Usage Decision LIST reply', async () => {
    sap.call.mockResolvedValue({ status: 200, body: JSON.stringify([{ WERKS: '3750', PRUEFLOS: 140000000006, STATUS: 'INSP RREC', AUFNR: '240000000010', EQUNR: '100000056', EQKTX: 'Pressure Gauge' }]) });
    const [l] = await fetchInspectionLots({ plant: '3750', fromDate: '01-01-2025', toDate: '09-12-2026' });
    expect(l).toMatchObject({ plant: '3750', inspectionLot: '140000000006', lotStatus: 'INSP RREC', orderNo: '240000000010', equipmentNo: '100000056', equipmentDescription: 'Pressure Gauge' });
  });
  it('uses the selected lot and inspection operation for GET-shaped POST', async () => {
    sap.call.mockResolvedValue({ status: 200, body: JSON.stringify({ ...rr, INSPOPER: '0020' }) });
    await fetchLotCharacteristics(lot, '0020');
    expect(sap.call).toHaveBeenCalledTimes(1);
    expect(sap.call).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', endpointPath: RR_ENDPOINT }), { GET: { INSPLOT: lot, INSPOPER: '0020' } });
  });
  it('uses DETAIL only and rejects a mismatched returned lot', async () => {
    sap.call.mockResolvedValue({ status: 200, body: JSON.stringify({ INSPLOT: '140000000006' }) });
    await expect(fetchUsageDecisionDetail(lot)).rejects.toThrow('different inspection lot');
    expect(sap.call).toHaveBeenCalledWith(expect.objectContaining({ endpointPath: UD_ENDPOINT }), { DETAIL: { INSPLOT: lot } });
  });
  it('loads recorded values using characteristic-specific SAP units, not undocumented RESVAL fields', async () => {
    sap.call.mockResolvedValueOnce({ status: 200, body: { ...rr, RESVAL: [{ unknown: '4.0' }] } });
    sap.call.mockResolvedValueOnce({ status: 200, body: { INSPLOT: lot, CHARNO: '0010', UNITS: [{ NO: '1', MEASURED_VALUE: '4.02', ORIGINAL_VALUE: '4.02', VALUATION: 'A', INSP_UNIT_NO: 'UP' }] } });
    expect((await fetchLotCharacteristics(lot))[0].values[0]).toMatchObject({ number: '1', measuredValue: '4.02', unit: 'UP' });
    expect(sap.call.mock.calls[1][1]).toEqual({ SPLIT: { INSPLOT: lot, CHARNO: '10' } });
  });
  it('Results Recording LIST posts DD-MM-YYYY dates to its endpoint and maps the supplied reply', async () => {
    sap.call.mockResolvedValue({ status: 200, body: JSON.stringify([{ WERKS: '3750', PRUEFLOS: 140000000017, LOT_CREATED: '2026-12-07', AUFNR: '240000000025', ORDER_DESC: 'Cal PT', EQUNR: '100000136', EQKTX: 'PT', STATUS: 'REL CALC' }]) });
    const l = await fetchRecordingLots({ plant: '3750', fromDate: '01-12-2026', toDate: '09-12-2026' });
    expect(sap.call).toHaveBeenCalledWith(expect.objectContaining({ endpointPath: RR_ENDPOINT }), { LIST: { PLANT: '3750', FROM_DATE: '01-12-2026', TO_DATE: '09-12-2026' } });
    expect(l[0]).toMatchObject({ inspectionLot: '140000000017', lotCreatedDate: '2026-12-07', orderDescription: 'Cal PT', lotStatus: 'REL CALC' });
  });
});

it('automatically associates reordered characteristic units and retains IDs in an edited Save', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: { ...rr, CHAR: [
    { CHARNO: '20', INSPECTED: '2' }, { CHARNO: '10', INSPECTED: '2' },
  ] } });
  sap.call.mockResolvedValueOnce({ status: 200, body: { INSPLOT: lot, CHARNO: '0020', UNITS: [
    { NO: '2', ORIGINAL_VALUE: '3.97', INSP_UNIT_NO: 'DOWN', VALUATION: 'A' },
    { NO: '1', MEASURED_VALUE: '0', INSP_UNIT_NO: 'UP', VALUATION: 'R' },
  ] } });
  sap.call.mockResolvedValueOnce({ status: 200, body: { INSPLOT: lot, CHARNO: '10', UNITS: [{ NO: '1', MEASURED_VALUE: '4.02', INSP_UNIT_NO: 'UP', VALUATION: 'A' }] } });
  const loaded = await fetchLotCharacteristics(lot);
  expect(loaded.map(c => [c.number, c.values.map(v => v.measuredValue)])).toEqual([['20', ['3.97', '0']], ['10', ['4.02']]]);
  loaded[1].values[0].measuredValue = '4.03';
  expect(buildRecordingSavePayload(lot, '0010', loaded).RESVAL).toEqual([
    { INSPCHAR: '0020', RES_NO: '0002', ORIGINAL_INPUT: '3.97', RES_VALUAT: 'A', EXT_NO: 'DOWN', REMARK: '' },
    { INSPCHAR: '0020', RES_NO: '0001', ORIGINAL_INPUT: '0', RES_VALUAT: 'R', EXT_NO: 'UP', REMARK: '' },
    { INSPCHAR: '0010', RES_NO: '0001', ORIGINAL_INPUT: '4.03', RES_VALUAT: 'A', EXT_NO: 'UP', REMARK: '' },
  ]);
});

it('new lots retain deferred Split and empty editable values', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: rr });
  expect((await fetchLotCharacteristics(lot))[0].values).toEqual([]);
  expect(sap.call).toHaveBeenCalledTimes(1);
});

it('rejects a recorded unit read belonging to a different characteristic', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: { ...rr, RESVAL: [{}] } });
  sap.call.mockResolvedValueOnce({ status: 200, body: { INSPLOT: lot, CHARNO: '20', UNITS: [{ NO: '1', MEASURED_VALUE: '4.02' }] } });
  await expect(fetchLotCharacteristics(lot)).rejects.toThrow('different characteristic');
});

it('blocks recorded units without numeric result IDs rather than sending incorrect updates', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: { ...rr, RESVAL: [{}] } });
  sap.call.mockResolvedValueOnce({ status: 200, body: { INSPLOT: lot, CHARNO: '10', UNITS: [{ INSP_UNIT_NO: 'UP', MEASURED_VALUE: '4.02' }] } });
  await expect(fetchLotCharacteristics(lot)).rejects.toThrow('result numbers');
});

it('does not silently open recorded lots when automatic unit loading fails', async () => {
  sap.call.mockResolvedValueOnce({ status: 200, body: { ...rr, RESVAL: [{}] } });
  sap.call.mockResolvedValueOnce({ status: 500, body: 'Unavailable' });
  await expect(fetchLotCharacteristics(lot)).rejects.toThrow('HTTP 500');
});
