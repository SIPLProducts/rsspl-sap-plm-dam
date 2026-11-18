import { describe, it, expect } from 'vitest';
import { buildGatePassReportBody, emptyReportFilters, parseGatePassReport } from '@/lib/sapGatePassReport';
import data from './fixtures/gatePassReport.json';
describe('gate pass report', () => {
  it('sends the screen pass type and SAP dates', () => {
    const b = buildGatePassReportBody('NRGP', { ...emptyReportFilters(), dateFrom: '2026-10-13', plantFrom: '3750' });
    expect(b.GP_TYPE_FROM).toEqual(['NRGP']); expect(b.DATE_FROM).toEqual(['20261013']); expect(b.PLANT_TO).toEqual([]);
  });
  it('reads rows only for matching type and success', () => {
    const r = parseGatePassReport(JSON.stringify(data), 'RGP');
    expect(r.ok && r.rows.length).toBe(2);
    const n = parseGatePassReport(JSON.stringify(data), 'NRGP');
    expect(n.ok && n.rows.length).toBe(0);
    expect(parseGatePassReport('{"success":false,"message":"x"}', 'RGP').ok).toBe(false);
  });
});
