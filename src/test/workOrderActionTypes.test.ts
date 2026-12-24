import { describe, expect, it } from 'vitest';
import { workOrderActionTypeOptions } from '@/lib/workOrderOrderTypes';

describe('Work Order Actions type ordering', () => {
  it('sorts ZM01 onward, excludes legacy filter options and preserves the input', () => {
    const codes = ['ZM04', 'ZM01', 'ZM03', 'ZM02', 'ZM06', 'ZM05', 'ZM07', 'PM01', 'RP01', 'RP02', '', 'ZM02'];
    expect(workOrderActionTypeOptions(codes)).toEqual(['ZM01', 'ZM02', 'ZM03', 'ZM04', 'ZM05', 'ZM06', 'ZM07']);
    expect(codes).toHaveLength(12);
    expect(codes[0]).toBe('ZM04');
    expect(codes).toContain('PM01');
  });
  it('retains unknown SAP codes and orders numeric suffixes naturally', () => {
    expect(workOrderActionTypeOptions(['ZM10', 'ZM2', 'ZZ01'])).toEqual(['ZM2', 'ZM10', 'ZZ01']);
  });
});