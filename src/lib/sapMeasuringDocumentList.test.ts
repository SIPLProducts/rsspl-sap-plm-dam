import { describe, it, expect } from 'vitest';
import { buildMeasuringDocumentListPayload, emptyMdListFilters, isMeasuringDocumentListConfig, parseMeasuringDocumentList } from './sapMeasuringDocumentList';
import { selectMeasuringDocumentDisplayConfig } from './sapMeasuringDocumentDisplay';

const path = '/dam/mes_document/doc?sap-client=300';
const tpl = JSON.stringify({ list: { mpt_from: '37', mpt_to: '', equnr_from: '', equnr_to: '', date_from: '', date_to: '', time_from: '', time_to: '', mdocm_from: '', mdocm_to: ' ', catlog: '', codgr: '', vlcod: '' } });
const cfg = { name: 'Measuring Document List', method: 'GET', endpointPath: path, bodyTemplate: tpl, fields: [], bodyRootKey: '', status: 'Active' } as any;

describe('Measuring Document List API', () => {
  it('is identified by its list template, not the other mes_document GETs', () => {
    expect(isMeasuringDocumentListConfig(cfg)).toBe(true);
    expect(isMeasuringDocumentListConfig({ ...cfg, bodyTemplate: '{"MEASDOC":""}' })).toBe(false);
    expect(isMeasuringDocumentListConfig({ ...cfg, bodyTemplate: '{"get_data":{"MEASDOC":""}}' })).toBe(false);
    expect(isMeasuringDocumentListConfig({ ...cfg, bodyTemplate: '{"point":{"equnr":""}}' })).toBe(false);
    expect(selectMeasuringDocumentDisplayConfig([cfg], '')).toBeUndefined();
  });
  it('sends every screen filter, replacing the template sample', () => {
    const body = buildMeasuringDocumentListPayload(cfg, { ...emptyMdListFilters(), equnr_from: ' 100000052 ' }) as any;
    expect(body).toEqual({ list: { ...emptyMdListFilters(), equnr_from: '100000052' } });
  });
  it('maps the supplied reply row', () => {
    const rows = parseMeasuringDocumentList(JSON.stringify([{ MEAS_DOC: '1', POINT: '5', DATE: '2026-09-25', TIME: '10:00:00', CANCL: '', RDTOT: '', CNTRC: '', CDIFC: '', UNITC: 'HR', EQUNR: '100000052', PTTXT: 'Air Compressor Running Hours', PSORT: 'RUNNING HOURS', PYEAC: '                  5840', ERNAM: 'SARVIINFO2', ERDAT: '2026-09-25', ERUHR: '13:35:54' }]));
    expect(rows).toEqual([{ measDoc: '1', point: '5', position: 'RUNNING HOURS', pointText: 'Air Compressor Running Hours', equipment: '100000052', date: '2026-09-25', time: '10:00:00', cancelled: '', reading: '', counter: '', difference: '', unit: 'HR', annualEstimate: '5840', createdBy: 'SARVIINFO2', createdOn: '2026-09-25', createdAt: '13:35:54' }]);
  });
});

describe('Measuring Document List empty replies', () => {
  it('shows no rows for empty or all-blank SAP replies', () => {
    expect(parseMeasuringDocumentList('')).toEqual([]);
    expect(parseMeasuringDocumentList('[]')).toEqual([]);
    expect(parseMeasuringDocumentList(JSON.stringify([{ MEAS_DOC: '', POINT: '', EQUNR: '' }]))).toEqual([]);
  });
});
