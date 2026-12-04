import { describe, it, expect } from 'vitest';
import { applyMainWorkCenterToOperations } from '@/lib/workOrderOperationWorkCenter';

describe('Operation Work Center default', () => {
  it('fills blank rows with the Main Work Center', () => {
    expect(applyMainWorkCenterToOperations([{ ARBPL: '' }], '', '3750OP', new Set())).toEqual([{ ARBPL: '3750OP' }]);
  });
  it('follows a changed Main Work Center on untouched rows', () => {
    expect(applyMainWorkCenterToOperations([{ ARBPL: '3750OP' }], '3750OP', '3750MECH', new Set())).toEqual([{ ARBPL: '3750MECH' }]);
  });
  it('keeps user-edited rows and different SAP values', () => {
    expect(applyMainWorkCenterToOperations([{ ARBPL: 'X' }, { ARBPL: 'SAPWC' }], '3750OP', '3750MECH', new Set([0]))).toBeNull();
  });
});
