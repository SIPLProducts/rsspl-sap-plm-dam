import { describe, it, expect } from 'vitest';
import { liveSapValue } from '@/lib/notificationLiveValue';
import { cleanTime } from '@/lib/sapNotifications';
describe('liveSapValue', () => {
  it('reads lowercase strmlfntime for Malfunction Start Time', () => {
    expect(cleanTime(liveSapValue({ strmlfntime: '10:49:21' }, 'STRMLFNTIME', 'AUZTV'))).toBe('10:49:21');
  });
  it('falls back to AUZTV', () => {
    expect(liveSapValue({ AUZTV: '104921' }, 'STRMLFNTIME', 'AUZTV')).toBe('104921');
  });
});
