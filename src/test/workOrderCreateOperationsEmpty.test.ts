import { describe, it, expect } from 'vitest';
import { blankVisibleRowValues, splitCreateOperations, buildNewCreateOperationRow } from '@/pages/CreateWorkOrder';

describe('Work Order Create operations start empty', () => {
  it('starts with no operation rows', () => {
    const { payload } = splitCreateOperations(blankVisibleRowValues({ OPERATIONS: [{ STEUS: 'PM03', ARBEH: 'MIN', DAUNE: 'D' }] }));
    expect(payload.OPERATIONS).toEqual([]);
  });
  it('adds a row with 0010, PM01 and H/H', () => {
    const { templateRow } = splitCreateOperations(blankVisibleRowValues({ OPERATIONS: [{ STEUS: 'PM03', ARBEH: 'MIN', DAUNE: 'D' }] }));
    const row = buildNewCreateOperationRow(templateRow, '0010');
    expect(row.ACTIVITY).toBe('0010');
    expect(row.STEUS).toBe('PM01');
    expect(row.ARBEH).toBe('H');
    expect(row.DAUNE).toBe('H');
  });
});
