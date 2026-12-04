import { describe, it, expect } from 'vitest';
import { isMeasuringEquipmentPointsConfig, buildMeasuringEquipmentPointsPayload, parseMeasuringEquipmentPoints } from './sapMeasuringEquipmentPoints';

const cfg = { method: 'GET', endpointPath: '/dam/mes_document/doc?sap-client=300', bodyTemplate: '{"point":{"equnr":""}}', name: 'X', fields: [], bodyRootKey: '' } as any;
describe('measuring equipment points', () => {
  it('identifies by point template, not display/get_data', () => {
    expect(isMeasuringEquipmentPointsConfig(cfg)).toBe(true);
    expect(isMeasuringEquipmentPointsConfig({ ...cfg, bodyTemplate: '{"MEASDOC":""}' })).toBe(false);
  });
  it('sends equnr inside point', () => {
    expect(buildMeasuringEquipmentPointsPayload(cfg, ' 100000066 ')).toEqual({ point: { equnr: '100000066' } });
  });
  it('maps SAP reply columns', () => {
    const rows = parseMeasuringEquipmentPoints([{ PSORT: 'DE BEARING TEMPERATU', PTTXT: 'DE Bearing Temperature', MPTYP: 'M', POINT: '16' }, { PSORT: '', PTTXT: '', MPTYP: '', POINT: '' }]);
    expect(rows).toEqual([{ position: 'DE BEARING TEMPERATU', description: 'DE Bearing Temperature', category: 'M', point: '16' }]);
  });
});
