import { describe, it, expect } from 'vitest';
import { missingBreakdownFields, currentMalfunctionStart } from '@/lib/workOrderBreakdownRequirements';
describe('breakdown order type requirements', () => {
  it('ZM02 requires start date, time and Breakdown', () => {
    expect(missingBreakdownFields('ZM02', { start: '', time: '', breakdown: '' })).toEqual(['Malf.Start', 'Malfunction Start Time', 'Breakdown']);
    expect(missingBreakdownFields('ZM02', { start: '20261204', time: '23:30:00', breakdown: 'X' })).toEqual([]);
  });
  it('other order types are not affected', () => {
    expect(missingBreakdownFields('ZM06', { start: '', time: '', breakdown: '' })).toEqual([]);
  });
  it('fills the current date and time', () => {
    expect(currentMalfunctionStart(new Date(2026, 11, 4, 23, 5, 9))).toEqual({ date: '2026-12-04', time: '23:05:09' });
  });
});
