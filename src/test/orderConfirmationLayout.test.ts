import { describe, it, expect } from 'vitest';
import { groupOrderConfirmationFields } from '@/lib/orderConfirmationLayout';

describe('order confirmation layout', () => {
  it('places every configured field in exactly one section, unknown keys in additional', () => {
    const fields = ['AUFNRD', 'VORNR', 'WORK_CNTR', 'AUERU', 'ISDD', 'LTXA1', 'ZCUSTOM'].map(sapParameter => ({ sapParameter }));
    const g = groupOrderConfirmationFields(fields);
    const total = Object.values(g).reduce((n, a) => n + a.length, 0);
    expect(total).toBe(fields.length);
    expect(g.order.map(f => f.sapParameter)).toEqual(['AUFNRD', 'VORNR']);
    expect(g.indicators.map(f => f.sapParameter)).toEqual(['AUERU']);
    expect(g.additional.map(f => f.sapParameter)).toEqual(['ZCUSTOM']);
  });
});
