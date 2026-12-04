import { describe, it, expect } from 'vitest';
import { isWorkOrderLookupBody } from './sapWorkOrderLookup';
describe('isWorkOrderLookupBody', () => {
  it('keeps WORD_TYPE bodies unchanged (not a detail lookup)', () => {
    expect(isWorkOrderLookupBody({ WORD_TYPE: 'ZM06' })).toBe(false);
  });
  it('treats order bodies as detail lookup', () => {
    expect(isWorkOrderLookupBody({ order: '000001000043' })).toBe(true);
    expect(isWorkOrderLookupBody({ AUFNR: '1' })).toBe(true);
  });
});
