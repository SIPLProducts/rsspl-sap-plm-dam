import { describe, it, expect } from 'vitest';
import { buildRgpReportPayload, parseRgpReport, EMPTY_REPORT_FILTERS } from '@/lib/sapRgpReport';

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
