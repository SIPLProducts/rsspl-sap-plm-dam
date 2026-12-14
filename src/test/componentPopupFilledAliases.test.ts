import { describe, it, expect } from 'vitest';
import { pickFilled, EXTERNAL_FIELD_ALIASES } from '@/components/work-orders/OperationExternalDialog';
import { liveRowCellValue } from '@/components/work-orders/workOrderLiveRowValue';
import { COMPONENT_COLUMNS } from '@/components/work-orders/workOrderComponentColumns';
const row = { SAKTO: '', AFNAM: '', BEDNR: '', MATKL: '', EKORG: '', EINHEIT: 'NOS', PLANT: '3750', EKGRP: '362', GL_ACCOUNT: '0400003195', PRICE: 74, CURRENCY: 'INR', PRICE_UNIT: 1, MATL_GROUP: 'ELEC_MCB', PURCH_ORG: '3000', PREQ_NAME: 'Shivaprasad', TRACKINGNO: '12345', MOVE_TYPE: '261' };
const A = EXTERNAL_FIELD_ALIASES as Record<string, string[]>;
describe('component popup reads filled SAP keys', () => {
  it.each([
    ['EKGRP', '362'], ['SAKTO', '0400003195'], ['PREIS', '74'], ['WAERS', 'INR'], ['PEINH', '1'],
    ['MATKL', 'ELEC_MCB'], ['EKORG', '3000'], ['AFNAM', 'Shivaprasad'], ['BEDNR', '12345'],
  ])('%s', (k, v) => expect(String(pickFilled(row, A[k]))).toBe(v));
  it('keeps a numeric zero Price Unit and a blank response blank', () => {
    expect(pickFilled({ PEINH: '', PRICE_UNIT: 0 }, A.PEINH)).toBe(0);
    expect(pickFilled({ PRICE_UNIT: '' }, A.PEINH)).toBe('');
  });
  it('unit falls back to EINHEIT', () => expect(pickFilled(row, ['MEINS', 'EINHEIT'])).toBe('NOS'));
  it('Components Plant and Movement Type', () => {
    const col = (l: string) => COMPONENT_COLUMNS.find(c => c.label.startsWith(l))!.aliases;
    expect(liveRowCellValue(row, col('Movement'))).toBe('261');
    expect(liveRowCellValue(row, col('Plnt'))).toBe('3750');
  });
});
