import { describe, it, expect } from 'vitest';
import { withDefaultWorkOrderDates } from './workOrderDefaultDates';
const now = new Date(2026, 11, 1);
describe('work order default dates', () => {
  it('fills blank dates with today', () => {
    expect(withDefaultWorkOrderDates({ StartDate: '', EndDate: '' }, now)).toEqual({ StartDate: '2026-12-01', EndDate: '2026-12-01' });
  });
  it('keeps existing dates', () => {
    expect(withDefaultWorkOrderDates({ StartDate: '2026-01-05', EndDate: '2026-01-09' }, now)).toEqual({ StartDate: '2026-01-05', EndDate: '2026-01-09' });
  });
});
