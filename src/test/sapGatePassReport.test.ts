import { describe, it, expect } from 'vitest';
import { buildGatePassReportBody, emptyReportFilters, parseGatePassReport } from '@/lib/sapGatePassReport';
import data from './fixtures/gatePassReport.json';
describe('gate pass report', () => {
  it.each(['RGP', 'NRGP'] as const)('%s report displays preparedBy rather than requester or reqName', kind => {
    for (const key of ['preparedBy', 'PREPARED_BY', 'prepared_by']) {
      const raw = { success: true, data: [{ gpType: kind, requester: '2000', reqName: '2000', [key]: 'Engineer/Officer' }] };
      const before = JSON.stringify(raw);
      const result = parseGatePassReport(raw, kind);
      expect(result.ok && result.rows[0].requester).toBe('Engineer/Officer');
      expect(JSON.stringify(raw)).toBe(before);
    }
    const missing = parseGatePassReport({ success: true, data: [{ gpType: kind, requester: '2000', reqName: '2000' }] }, kind);
    expect(missing.ok && missing.rows[0].requester).toBe('');
  });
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
  it.each(['RGP', 'NRGP'] as const)('%s report retains destination and date aliases without changing SAP data', kind => {
    const raw = { success: true, data: [{ GP_TYPE: kind, SEND_ADDRESS: '', SENDING_TO: 'Hyderabad', RETURN_DATE: '0000-00-00', EXPECTED_DATE_OF_RETURN: '20261217' }] };
    const before = JSON.stringify(raw);
    const r = parseGatePassReport(raw, kind);
    expect(r.ok && r.rows[0]).toMatchObject({ sendAddress: 'Hyderabad', returnDate: '2026-12-17' });
    expect(JSON.stringify(raw)).toBe(before);
  });
  it('does not invent missing report values', () => {
    const r = parseGatePassReport({ success: true, data: [{ gpType: 'NRGP' }] }, 'NRGP');
    expect(r.ok && r.rows[0]).toMatchObject({ sendAddress: '', returnDate: '' });
  });
});
