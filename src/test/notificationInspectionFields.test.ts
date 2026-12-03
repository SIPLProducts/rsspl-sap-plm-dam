import { describe, it, expect } from 'vitest';
import { liveSapValue } from '@/lib/notificationLiveValue';
const row = { inspk: 'TECHNICAL IN', datan: '2026-12-03', qmdab: '0000-00-00' };
describe('Notification technical inspection fields', () => {
  it('reads INSPK for the responsible person', () => expect(liveSapValue(row, 'INSPK', 'TECH_INSPECTION_BY', 'ERNAM_TI')).toBe('TECHNICAL IN'));
  it('reads DATAN for the inspection date', () => expect(liveSapValue(row, 'DATAN', 'TECH_INSPECTION_ON', 'DATE_TI')).toBe('2026-12-03'));
  it('keeps old fallback names working', () => expect(liveSapValue({ TECH_INSPECTION_BY: 'X' }, 'INSPK', 'TECH_INSPECTION_BY')).toBe('X'));
});
