import { describe, it, expect } from 'vitest';
import { buildRgpReportPayload, parseRgpReport, EMPTY_REPORT_FILTERS, validateRgpReportFilters } from '@/lib/sapRgpReport';

describe('RGP report range validation', () => {
  it('requires a Plant before searching', () => {
    expect(validateRgpReportFilters(EMPTY_REPORT_FILTERS)).toBe('Plant is required.');
    expect(validateRgpReportFilters({ ...EMPTY_REPORT_FILTERS, plantHigh: '1083' })).toBe('Plant is required.');
  });
  it('accepts a Plant with empty and valid ranges', () => {
    expect(validateRgpReportFilters({ ...EMPTY_REPORT_FILTERS, plantLow: '1083' })).toBe('');
    expect(validateRgpReportFilters({ ...EMPTY_REPORT_FILTERS, plantLow: '1083', orderLow: '210000000201', orderHigh: '230000000002' })).toBe('');
  });
  it('rejects "To" lower than "From" for orders and dates', () => {
    expect(validateRgpReportFilters({ ...EMPTY_REPORT_FILTERS, plantLow: '1083', poLow: '4500000010', poHigh: '4500000002' })).toMatch(/^Purchase Order/);
    expect(validateRgpReportFilters({ ...EMPTY_REPORT_FILTERS, plantLow: '1083', dateLow: '2026-09-30', dateHigh: '2026-09-01' })).toMatch(/^Date/);
  });
  it('reads the requester name from report rows', () => {
    expect(parseRgpReport({ RECORDS: [{ RL_NO: '1000000003', REQ_NAME: 'SARVIINFO' }] })[0].reqName).toBe('SARVIINFO');
  });
});

const tpl = JSON.stringify({ PLANT: [{ LOW: '3750', HIGH: '' }], PASS_DATE: [{ LOW: '', HIGH: '' }], DEPARTMENT: [{ LOW: 'Electrical', HIGH: '' }], MNTNCE_ORDER: [], PURCHASE_ORDER: [] });

describe('RGP report payload', () => {
  it('sends empty ranges when no filters are chosen (no template samples)', () => {
    expect(buildRgpReportPayload({ bodyTemplate: tpl }, EMPTY_REPORT_FILTERS)).toEqual({ PLANT: [], PASS_DATE: [], DEPARTMENT: [], MNTNCE_ORDER: [], PURCHASE_ORDER: [] });
  });
  it('maps filters into LOW/HIGH ranges', () => {
    const p = buildRgpReportPayload({ bodyTemplate: tpl }, { ...EMPTY_REPORT_FILTERS, plantLow: '1083', dateLow: '2026-09-01', dateHigh: '2026-09-30', department: 'Electrical Department' });
    expect(p.PLANT).toEqual([{ LOW: '1083', HIGH: '' }]);
    expect(p.PASS_DATE).toEqual([{ LOW: '2026-09-01', HIGH: '2026-09-30' }]);
    expect(p.DEPARTMENT).toEqual([{ LOW: 'Electrical Department', HIGH: '' }]);
  });
  it('reads RECORDS from the response', () => {
    const r = parseRgpReport({ RECORDS: [{ RL_NO: '1000000003', PLANT: '1083', DEPT: 'Electrical', ITEMS: [{ ITEM_NO: 1, MAT_DESC: 'Mat1', UOM: 'EA', QTY: 2 }] }] });
    expect(r).toHaveLength(1);
    expect(r[0].department).toBe('Electrical');
    expect(r[0].rows[0].qty).toBe('2');
  });
});
