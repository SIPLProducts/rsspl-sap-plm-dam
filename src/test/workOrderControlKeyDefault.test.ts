import { describe, it, expect } from 'vitest';
import { blankVisibleRowValues } from '@/pages/CreateWorkOrder';

describe('Work Order Create Control Key default', () => {
  it('new operation rows start with PM01', () => {
    const out = blankVisibleRowValues({ OPERATIONS: [{ STEUS: 'PM03', LTXA1: 'x' }] }) as { OPERATIONS: Record<string, unknown>[] };
    expect(out.OPERATIONS[0].STEUS).toBe('PM01');
    expect(out.OPERATIONS[0].LTXA1).toBe('');
  });
});
