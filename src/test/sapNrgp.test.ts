import { describe, it, expect } from 'vitest';
import { buildRgpCreatePayload } from '@/lib/sapRgpCreate';
import { buildRgpChangePayload, findRgpRecord, normalizeRgpRecord } from '@/lib/sapRgpChange';
import { buildRgpReportPayload, parseRgpReport, EMPTY_REPORT_FILTERS } from '@/lib/sapRgpReport';
import { NRGP_DEPARTMENTS } from '@/pages/NrgpCreateScreen';

const tpl = JSON.stringify({ ACTION: 'CREATE', GP_TYPE: 'RGP', PLANT: '', RETURN_DATE: '', ITEMS: [] });
const form = { plant: '1083', department: 'IT Department', order: '', po: '', purpose: 'Scrap', address: 'Vendor', vehicle: 'TS09', returnDate: '2026-12-01', remarks: '' };
const body = [
  { RL_NO: '1000000005', GP_TYPE: 'RGP', PLANT: '1083' },
  { RL_NO: '1000000006', GP_TYPE: 'NRGP', PLANT: '1083' },
];

describe('NRGP rules', () => {
  it('lists the eight NRGP departments including Environmental', () => {
    expect(NRGP_DEPARTMENTS).toHaveLength(8);
    expect(NRGP_DEPARTMENTS).toContain('Environmental Department');
  });
  it('Create sends GP_TYPE NRGP and no return date', () => {
    const p = buildRgpCreatePayload({ bodyTemplate: tpl }, form, [{ code: '', desc: 'M', uom: 'EA', qty: '1' }], 'NRGP');
    expect(p.GP_TYPE).toBe('NRGP');
    expect('RETURN_DATE' in p).toBe(false);
  });
  it('RGP Create still sends RGP with return date', () => {
    const p = buildRgpCreatePayload({ bodyTemplate: tpl }, form, [], 'RGP');
    expect(p.GP_TYPE).toBe('RGP');
    expect(p.RETURN_DATE).toBe('20261201');
  });
  it('NRGP search never opens an RGP record and vice versa', () => {
    expect(findRgpRecord(body, '1000000005', 'NRGP')).toBeNull();
    expect(findRgpRecord(body, '1000000006', 'NRGP')?.rlNo).toBe('1000000006');
    expect(findRgpRecord(body, '1000000006', 'RGP')).toBeNull();
  });
  it('Report keeps only matching pass type', () => {
    expect(parseRgpReport(body, 'NRGP').map(r => r.rlNo)).toEqual(['1000000006']);
    expect(parseRgpReport(body, 'RGP').map(r => r.rlNo)).toEqual(['1000000005']);
    expect(buildRgpReportPayload({ bodyTemplate: '{"PLANT":[]}' }, EMPTY_REPORT_FILTERS, 'NRGP')).not.toHaveProperty('RETURN_DATE');
  });
  it('Change keeps NRGP type and drops return date', () => {
    const rec = normalizeRgpRecord(body[1]);
    const p = buildRgpChangePayload({ bodyTemplate: tpl }, rec, form, [], 'NRGP');
    expect(p.GP_TYPE).toBe('NRGP');
    expect('RETURN_DATE' in p).toBe(false);
    expect(p.RL_NO).toBe('1000000006');
  });
});
