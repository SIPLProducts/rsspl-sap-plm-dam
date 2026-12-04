import { describe, it, expect } from 'vitest';
import { buildLineColumns, formatLineCell } from './orderConfirmationLines';

describe('buildLineColumns', () => {
  it('orders known SAP keys like IW42', () => {
    const cols = buildLineColumns([{ LTXA1: 'x', ARBPL: '3750EL', RUECK: '136145', ACTIVITY: '0010' }]);
    expect(cols.map(c => c.key)).toEqual(['ACTIVITY', 'ARBPL', 'LTXA1']);
  });
  it('hides columns outside the required list', () => {
    expect(buildLineColumns([{ ACTIVITY: '0010', NEWFIELD: 'A' }]).map(c => c.key)).toEqual(['ACTIVITY']);
  });
  it('keeps columns SAP returned empty', () => {
    expect(buildLineColumns([{ ACTIVITY: '0010', GRUND: '' }]).map(c => c.key)).toEqual(['ACTIVITY', 'GRUND']);
  });
  it('formats SAP dates', () => {
    expect(formatLineCell('20261118', 'date')).toBe('18.11.2026');
  });
});

import { READ_ONLY_LINE_KEYS, lineDateToInput, inputToLineDate } from './orderConfirmationLines';
describe('editable lines', () => {
  it('keeps confirmation number and counter read-only', () => {
    expect(READ_ONLY_LINE_KEYS.has('CONFIRMATION_NUMBER')).toBe(true);
    expect(READ_ONLY_LINE_KEYS.has('CONFIRMATION_COUNTER')).toBe(true);
    expect(READ_ONLY_LINE_KEYS.has('ACTUAL_WORK')).toBe(false);
  });
  it('round-trips SAP dates in their original format', () => {
    expect(lineDateToInput('20261118')).toBe('2026-11-18');
    expect(lineDateToInput('0000-00-00')).toBe('');
    expect(inputToLineDate('2026-11-19', '20261118')).toBe('20261119');
    expect(inputToLineDate('2026-11-19', '2026-11-18')).toBe('2026-11-19');
  });
});

import { buildLineColumns as _b } from './orderConfirmationLines';
describe('empty SAP fields', () => {
  it('keeps flag columns when every line has blank flags', () => {
    const cols = _b([{ OPERATION: '0010', FINAL_CONFIRMATION: '', NO_REMAINING_WORK: '', CLEAR_OPEN_RESERVATIONS: '' }]);
    expect(cols.filter(c => c.kind === 'flag').map(c => c.key)).toEqual(['FINAL_CONFIRMATION', 'NO_REMAINING_WORK', 'CLEAR_OPEN_RESERVATIONS']);
  });
});

describe('required Order Confirmation columns', () => {
  it('hides scheduled and cumulative columns but keeps their values on the line', () => {
    const line = { OPERATION: '0010', REASON: 'R', EARLIEST_END_DATE: '20260927', TOTAL_CUMULATIVE_ACTUAL_WORK: '8.000' };
    expect(buildLineColumns([line]).map(c => c.key)).toEqual(['OPERATION', 'REASON']);
    expect(line.EARLIEST_END_DATE).toBe('20260927');
  });
});
