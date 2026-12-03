import { describe, it, expect } from 'vitest';
import { numberOperationRows, numberPayloadOperations } from '@/components/work-orders/workOrderOperationNumbers';

describe('operation numbering', () => {
  it('first empty operation becomes 0010', () => {
    expect(numberPayloadOperations({ OPERATIONS: [{ ACTIVITY: '', LTXA1: '' }] }).OPERATIONS).toEqual([{ ACTIVITY: '0010', LTXA1: '' }]);
  });
  it('rows are numbered 0010, 0020, 0030', () => {
    expect(numberOperationRows([{ ACTIVITY: '' }, { ACTIVITY: '' }, { VORNR: '' }])).toEqual([{ ACTIVITY: '0010' }, { ACTIVITY: '0020' }, { VORNR: '0030' }]);
  });
  it('keeps existing numbers', () => {
    expect(numberOperationRows([{ ACTIVITY: '0050' }])).toEqual([{ ACTIVITY: '0050' }]);
  });
});
