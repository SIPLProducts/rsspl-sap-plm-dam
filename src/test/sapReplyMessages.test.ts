import { describe, it, expect } from 'vitest';
import { getSapWorkOrderBusinessResult, describeChangeWorkOrderFailure } from '@/lib/sapWorkOrderChange';
describe('SAP reply reason', () => {
  it('reads MESSAGE key', () => {
    const b = getSapWorkOrderBusinessResult([{ STATUS: 'FALSE', MESSAGE: 'Enter material group' }]);
    expect(describeChangeWorkOrderFailure(200, b)).toBe('Enter material group');
  });
  it('reads nested RETURN with TYPE E', () => {
    const b = getSapWorkOrderBusinessResult({ RETURN: [{ TYPE: 'E', MESSAGE: 'Purchasing group missing' }] });
    expect(b.failed).toBe(true);
    expect(b.message).toBe('Purchasing group missing');
  });
  it('no reason fallback', () => {
    const b = getSapWorkOrderBusinessResult([{ STATUS: 'FALSE' }]);
    expect(describeChangeWorkOrderFailure(200, b)).toContain('gave no reason');
  });
});
