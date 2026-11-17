import { describe, it, expect } from 'vitest';
import { isMeasuringPointFetchConfig, buildMeasuringPointFetchPayload, parseMeasuringPointFetch } from '@/lib/sapMeasuringPointFetch';
import { selectMeasuringDocumentDisplayConfig } from '@/lib/sapMeasuringDocumentDisplay';

const path = '/dam/mes_document/doc?sap-client=300';
const fetchCfg: any = { status: 'Active', method: 'GET', endpointPath: path, bodyTemplate: '{"get_data":{"MEASDOC":""}}', fields: [] };
const displayCfg: any = { status: 'Active', method: 'GET', endpointPath: path, bodyTemplate: '{"MEASDOC":""}', fields: [] };

describe('Measuring Point Fetch', () => {
  it('is told apart from Display by the get_data template', () => {
    expect(isMeasuringPointFetchConfig(fetchCfg)).toBe(true);
    expect(isMeasuringPointFetchConfig(displayCfg)).toBe(false);
    expect(selectMeasuringDocumentDisplayConfig([fetchCfg, displayCfg], '')).toBe(displayCfg);
  });
  it('sends the point inside get_data.MEASDOC', () => {
    expect(buildMeasuringPointFetchPayload(fetchCfg, ' 43 ')).toEqual({ get_data: { MEASDOC: '43' } });
  });
  it('maps the SAP reply', () => {
    const r = parseMeasuringPointFetch(JSON.stringify({ PSORT: 'DE BEARING 1', ATINN: 'RUNNING_HOURS', MSEHI: 'HR', EQUNR: '100000073', EQKTU: 'GRATE2 DRY ZONE DCC2', EQTYP: 'M' }));
    expect(r.detail).toEqual({ position: 'DE BEARING 1', characteristic: 'RUNNING_HOURS', unit: 'HR', equipment: '100000073', equipmentText: 'GRATE2 DRY ZONE DCC2', category: 'M' });
    expect(parseMeasuringPointFetch('{"PSORT":"","EQUNR":""}').found).toBe(false);
  });
});
