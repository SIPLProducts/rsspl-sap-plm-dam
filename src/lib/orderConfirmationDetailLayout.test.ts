import { describe, it, expect } from 'vitest';
import { CONFIRMATION_SLOTS, presentSlots, resolveKey, slotText, additionalKeys } from './orderConfirmationDetailLayout';

describe('order confirmation actual data mapping', () => {
  it('prefers Mass Fetch key and falls back to older key', () => {
    expect(resolveKey({ ACTUAL_WORK: '2.0', ISMNW: '9' }, ['ACTUAL_WORK', 'ISMNW'])).toBe('ACTUAL_WORK');
    expect(resolveKey({ ISMNW: '9' }, ['ACTUAL_WORK', 'ISMNW'])).toBe('ISMNW');
  });
  it('keeps SAP blanks blank and shows only returned slots', () => {
    const row = { CONFIRMATION_NUMBER: '136238', PERSONNEL_NUMBER: null };
    expect(slotText(row, 'PERSONNEL_NUMBER')).toBe('');
    expect(presentSlots(row, CONFIRMATION_SLOTS).map(s => s.id)).toEqual(['conf', 'pers']);
  });
  it('lists unknown scalar keys as additional', () => {
    expect(additionalKeys({ CONFIRMATION_NUMBER: '1', ZEXTRA: 'x', OPERATION: '0010' })).toEqual(['ZEXTRA']);
  });
});
