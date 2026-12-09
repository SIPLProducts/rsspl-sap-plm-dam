import { describe, it, expect } from 'vitest';
import { parseLotList, parseCharacteristics, parseUdDetail } from './sapCalibrationRecording';
describe('QA32 parsers', () => {
  it('maps LIST rows', () => {
    const l = parseLotList([{ WERKS: '3750', PRUEFLOS: 140000000006, STATUS: 'INSP RREC', AUFNR: '240000000010', EQUNR: '100000056', EQKTX: 'Pressure Gauge' }]);
    expect(l[0]).toMatchObject({ plant: '3750', inspectionLot: '140000000006', lotStatus: 'INSP RREC', orderNo: '240000000010', equipmentDescription: 'Pressure Gauge' });
    expect(parseLotList('[]')).toEqual([]);
  });
  it('maps CHAR rows', () => {
    expect(parseCharacteristics({ CHAR: [{ CHARNO: '10', CHARACTERISTICS: 'Pressure_4 MA', SPECIFICATIONS: '3.96 .. 4.04 mA', INSPECT: '2' }] })[0]).toMatchObject({ number: '10', inspect: '2' });
  });
  it('maps UD detail', () => {
    expect(parseUdDetail({ INSPLOT: '1', COMPLETION_DATE: '2026-12-07', SYSTEM_DATE: '2026-12-08' })).toMatchObject({ completionDate: '2026-12-07', systemDate: '2026-12-08' });
  });
});
