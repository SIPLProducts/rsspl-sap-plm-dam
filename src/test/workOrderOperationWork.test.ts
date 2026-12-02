import { describe, it, expect } from 'vitest';
import { calculateOperationWork } from '@/components/work-orders/workOrderOperationWork';
describe('calculateOperationWork', () => {
  it('2 × 8 = 16', () => expect(calculateOperationWork('2', '8')).toBe(16));
  it('1.5 × 2 = 3', () => expect(calculateOperationWork(1.5, 2)).toBe(3));
  it('blank gives null', () => expect(calculateOperationWork('', '8')).toBeNull());
  it('non-numeric gives null', () => expect(calculateOperationWork('2', 'abc')).toBeNull());
});
