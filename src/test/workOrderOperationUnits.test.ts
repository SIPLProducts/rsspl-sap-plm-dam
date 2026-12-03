import { describe, it, expect } from 'vitest';
import { blankVisibleRowValues } from '@/pages/CreateWorkOrder';

describe('Work Order Create operation unit defaults', () => {
  it('defaults Work Unit (ARBEH) and Duration Unit (DAUNE) to H', () => {
    const row = (blankVisibleRowValues({ OPERATIONS: [{ ARBEH: 'MIN', DAUNE: 'D', STEUS: 'PM03' }] }).OPERATIONS as Record<string, unknown>[])[0];
    expect(row.ARBEH).toBe('H');
    expect(row.DAUNE).toBe('H');
    expect(row.STEUS).toBe('PM01');
  });
  it('adds DAUNE = H when the template row has no duration unit', () => {
    const row = (blankVisibleRowValues({ OPERATIONS: [{ ARBEH: 'MIN' }] }).OPERATIONS as Record<string, unknown>[])[0];
    expect(row.DAUNE).toBe('H');
  });
});
