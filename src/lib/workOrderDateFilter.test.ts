import { describe, it, expect } from 'vitest';
import { matchesCreatedDateRange } from './workOrderDateFilter';

describe('matchesCreatedDateRange', () => {
  it('includes dates inside the range', () => expect(matchesCreatedDateRange('20261205', '2026-12-01', '2026-12-07')).toBe(true));
  it('includes boundary dates', () => {
    expect(matchesCreatedDateRange('2026-12-01', '2026-12-01', '2026-12-07')).toBe(true);
    expect(matchesCreatedDateRange('07.12.2026', '2026-12-01', '2026-12-07')).toBe(true);
  });
  it('excludes dates outside the range', () => expect(matchesCreatedDateRange('20261208', '2026-12-01', '2026-12-07')).toBe(false));
  it('excludes blank dates only while filtering', () => {
    expect(matchesCreatedDateRange('', '2026-12-01', '')).toBe(false);
    expect(matchesCreatedDateRange('', '', '')).toBe(true);
  });
});
