import { describe, it, expect } from 'vitest';
import { WORK_ORDER_ORDER_TYPES } from './workOrderOrderTypes';
describe('work order order types', () => {
  it('offers exactly ZM01-ZM07', () => {
    expect(WORK_ORDER_ORDER_TYPES.map(t => t.code)).toEqual(['ZM01','ZM02','ZM03','ZM04','ZM05','ZM06','ZM07']);
    expect(WORK_ORDER_ORDER_TYPES[1].description).toBe('RSPL-Breakdown Maintenance Order');
  });
});
