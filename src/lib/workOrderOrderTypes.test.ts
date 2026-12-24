import { describe, it, expect } from 'vitest';
import { WORK_ORDER_ORDER_TYPES, workOrderActionTypeOptions, workOrderTypeFilterLabel } from './workOrderOrderTypes';
describe('work order order types', () => {
  it('offers exactly ZM01-ZM07', () => {
    expect(WORK_ORDER_ORDER_TYPES.map(t => t.code)).toEqual(['ZM01','ZM02','ZM03','ZM04','ZM05','ZM06','ZM07']);
    expect(WORK_ORDER_ORDER_TYPES[1].description).toBe('RSPL-Breakdown Maintenance Order');
  });
  it('excludes only PM01, RP01 and RP02 from Actions options without mutating loaded types', () => {
    const codes = ['ZM04', 'PM01', 'ZM01', 'RP01', 'RP02', 'ZM01', '', 'CUSTOM'];
    expect(workOrderActionTypeOptions(codes)).toEqual(['ZM04', 'ZM01', 'CUSTOM']);
    expect(codes).toEqual(['ZM04', 'PM01', 'ZM01', 'RP01', 'RP02', 'ZM01', '', 'CUSTOM']);
  });
  it('retains all seven Create types when present in Actions results', () => {
    const codes = WORK_ORDER_ORDER_TYPES.map(type => type.code);
    expect(workOrderActionTypeOptions([...codes, 'PM01', 'RP01', 'RP02'])).toEqual(codes);
  });
  it('uses Create descriptions and keeps unknown type codes unchanged', () => {
    for (const type of WORK_ORDER_ORDER_TYPES) {
      expect(workOrderTypeFilterLabel(type.code)).toBe(`${type.code} - ${type.description}`);
    }
    expect(workOrderTypeFilterLabel('CUSTOM')).toBe('CUSTOM');
  });
});
