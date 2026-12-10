import { describe, it, expect } from 'vitest';
import sample from '@/test/fixtures/orderMassFetch.json';
import { buildConfirmationOverview, displayDate } from '@/lib/orderConfirmationDisplay';

describe('order confirmation display', () => {
  it('maps header, operation and confirmation line from Mass Fetch', () => {
    const o = buildConfirmationOverview(sample)!;
    expect(o.order).toBe('210000000316');
    expect(o.orderText).toBe('test for confirmation');
    expect(o.operations[0]).toMatchObject({ op: '0010', execStart: '10.11.2026', execEnd: '18.11.2026', work: '2.0', forecastWork: '2.0' });
    expect(o.operations[0].lines[0]).toMatchObject({ postingDate: '19.11.2026', workCenter: '3764EL', actualWork: '2.0', unit: 'HR', type: '' });
  });
  it('groups repeated operations into one with several lines', () => {
    const row = (sample as any[])[0];
    const o = buildConfirmationOverview([row, row])!;
    expect(o.operations).toHaveLength(1);
    expect(o.operations[0].lines).toHaveLength(2);
  });
  it('blanks zero dates and returns null for empty replies', () => {
    expect(displayDate('0000-00-00')).toBe('');
    expect(buildConfirmationOverview([])).toBeNull();
  });
  it('numbers lines and reads final/clear flags', () => {
    const o = buildConfirmationOverview([{ OPERATION: '0010', CONFIRMATION_INPUT: { POSTING_DATE: '2026-11-26', WORK_CENTER: 'X', FINAL_CONFIRMATION: 'X' } }, { OPERATION: '0010', CONFIRMATION_INPUT: { POSTING_DATE: '2026-11-26', WORK_CENTER: 'X' } }])!;
    expect(o.operations[0].lines.map(l => [l.counter, l.finalConf])).toEqual([['1', true], ['2', false]]);
  });
  it('carries confirmation number and counter for cancel', () => {
    const o = buildConfirmationOverview([{ OPERATION: '0010', CONFIRMATION_NUMBER: '136009', CONFIRMATION_COUNTER: '2', CONFIRMATION_INPUT: { POSTING_DATE: '2026-11-26', WORK_CENTER: 'X' } }])!;
    expect(o.operations[0].lines[0]).toMatchObject({ rueck: '136009', rmzhl: '2' });
  });
});
