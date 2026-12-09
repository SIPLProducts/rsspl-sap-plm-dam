import { describe, it, expect } from 'vitest';
import { defaultOperationQty } from '@/components/work-orders/OperationExternalDialog';
describe('Operation Qty default', () => {
  it('blank becomes 1', () => { expect(defaultOperationQty('')).toBe('1'); });
  it('keeps existing', () => { expect(defaultOperationQty('5')).toBe('5'); });
});
