import { describe, expect, it } from 'vitest';
import { normalizeWorkOrderLookupPayload } from '@/lib/sapWorkOrderLookup';

describe('Work Order detail lookup request', () => {
  it('uses the entered order directly without a hardcoded fallback or padding', () => {
    expect(normalizeWorkOrderLookupPayload({ order: ' 210000000015 ' })).toEqual({ order: '210000000015' });
    expect(normalizeWorkOrderLookupPayload({ AUFNR: '7001' })).toEqual({ order: '7001' });
    expect(normalizeWorkOrderLookupPayload({})).toEqual({ order: '' });
  });
});