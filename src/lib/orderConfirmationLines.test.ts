import { describe, it, expect } from 'vitest';
import { buildLineColumns, formatLineCell } from './orderConfirmationLines';

describe('buildLineColumns', () => {
  it('orders known SAP keys like IW42', () => {
    const cols = buildLineColumns([{ LTXA1: 'x', ARBPL: '3750EL', RUECK: '136145', ACTIVITY: '0010' }]);
    expect(cols.map(c => c.key)).toEqual(['RUECK', 'ACTIVITY', 'ARBPL', 'LTXA1']);
  });
  it('appends unknown returned keys', () => {
    expect(buildLineColumns([{ ACTIVITY: '0010', NEWFIELD: 'A' }]).map(c => c.key)).toEqual(['ACTIVITY', 'NEWFIELD']);
  });
  it('hides columns SAP returned empty', () => {
    expect(buildLineColumns([{ ACTIVITY: '0010', GRUND: '' }]).map(c => c.key)).toEqual(['ACTIVITY']);
  });
  it('formats SAP dates', () => {
    expect(formatLineCell('20261118', 'date')).toBe('18.11.2026');
  });
});
