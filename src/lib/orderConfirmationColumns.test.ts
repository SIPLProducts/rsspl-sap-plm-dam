import { describe, it, expect } from 'vitest';
import { buildLineColumns } from './orderConfirmationLines';
const line = { CONFIRMATION_NUMBER: '135629', CONFIRMATION_COUNTER: '1', OPERATION: '0010', SYSTEM_STATUS: 'CNF', ACTUAL_WORK: '8', REASON: '', CONFIRMATION_TEXT: 'x', LATEST_END_DATE: '20260927', TOTAL_ACTUAL_DURATION: '84503.2', WORK: '8', ACCOUNTING_INDICATOR: '' };
describe('Order Confirmation columns', () => {
  const keys = buildLineColumns([line]).map(c => c.key);
  it('keeps the first two and the chosen columns', () => {
    expect(keys).toEqual(['CONFIRMATION_NUMBER', 'CONFIRMATION_COUNTER', 'OPERATION', 'ACTUAL_WORK', 'REASON', 'CONFIRMATION_TEXT', 'SYSTEM_STATUS']);
  });
  it('hides other columns', () => {
    for (const k of ['LATEST_END_DATE', 'TOTAL_ACTUAL_DURATION', 'WORK', 'ACCOUNTING_INDICATOR']) expect(keys).not.toContain(k);
  });
});
