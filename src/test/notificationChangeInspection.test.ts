import { describe, it, expect } from 'vitest';
import { shapeChangeNotificationPayload } from '@/lib/sapNotificationChange';

describe('Change Notification technical inspection fields', () => {
  it('sends inspk and datan in CHANGE', () => {
    const out = shapeChangeNotificationPayload({ CHANGE: { QMNUM: '110000000633', inspk: 'TECHNICAL INSPECTOR', datan: '2026-12-03' } }) as any;
    expect(out.CHANGE.inspk).toBe('TECHNICAL IN');
    expect(out.CHANGE.datan).toBe('20261203');
    expect(out.CHANGE.QMNUM).toBe('110000000633');
  });
  it('reuses template key casing without duplicates', () => {
    const out = shapeChangeNotificationPayload({ CHANGE: { INSPK: 'ABC' } }, { INSPK: '' }) as any;
    expect(out.CHANGE.INSPK).toBe('ABC');
    expect('inspk' in out.CHANGE).toBe(false);
  });
});
