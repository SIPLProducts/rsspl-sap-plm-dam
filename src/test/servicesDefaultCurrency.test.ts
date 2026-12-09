import { describe, it, expect } from 'vitest';
import { withDefaultCurrency } from '@/components/work-orders/OperationExternalDialog';
describe('services currency default', () => {
  it('blank currency becomes INR', () => { expect(withDefaultCurrency([{ WAERS: '' }])[0].WAERS).toBe('INR'); });
  it('keeps SAP currency', () => { expect(withDefaultCurrency([{ WAERS: 'USD' }])[0].WAERS).toBe('USD'); });
});
