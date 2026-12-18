import { describe, it, expect } from 'vitest';
import { applyDateTimeDefaults, currentDateTimeDefaults } from '@/lib/notificationDateDefaults';
const d = currentDateTimeDefaults(new Date(2026, 9, 28, 18, 1, 5));
describe('notification date defaults', () => {
  it('formats now', () => expect(d).toEqual({ date: '2026-10-28', time: '18:01:05' }));
  it('leaves Required End Date blank while retaining other date defaults', () => {
    const values = { LTRMN: '', ltrmn: '', QMDAT: '', STRMN: '', AUSVN: '' };
    expect(applyDateTimeDefaults(values, d, new Set())).toEqual({
      LTRMN: '', ltrmn: '', QMDAT: d.date, STRMN: d.date, AUSVN: d.date,
    });
  });
  it('fills empty start fields, leaves end of malfunction and existing values', () => {
    const r = applyDateTimeDefaults({ DESSTTIME: '', STRMLFNTIME: '', ENDMLFNDATE: '', ENDMLFNTIME: '', LTRMN: '2026-11-01' }, d, new Set());
    expect(r).toEqual({ DESSTTIME: '18:01:05', STRMLFNTIME: '18:01:05', ENDMLFNDATE: '', ENDMLFNTIME: '', LTRMN: '2026-11-01' });
  });
  it('does not refill a key the user cleared', () => {
    const done = new Set<string>();
    applyDateTimeDefaults({ DESSTTIME: '' }, d, done);
    expect(applyDateTimeDefaults({ DESSTTIME: '' }, d, done)).toEqual({ DESSTTIME: '' });
  });
});
