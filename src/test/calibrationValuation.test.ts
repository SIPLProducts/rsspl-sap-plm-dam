import { describe, expect, it } from 'vitest';
import { formatCalibrationValuation } from '@/lib/calibrationValuation';

describe('calibration valuation display', () => {
  it.each([
    ['A', 'A Accepted (OK)'], ['R', 'R Rejected (not OK)'],
    ['', 'Not valuated'], [null, 'Not valuated'], [undefined, 'Not valuated'],
    ['   ', 'Not valuated'], [' A ', 'A Accepted (OK)'],
    ['UNKNOWN', 'UNKNOWN'], ['A Accepted (OK)', 'A Accepted (OK)'],
  ])('formats %s as %s', (value, expected) => {
    expect(formatCalibrationValuation(value)).toBe(expected);
  });
});