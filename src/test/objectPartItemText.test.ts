import { describe, it, expect } from 'vitest';
import { f4CodeText } from '@/lib/sapNotificationCauseF4';
const lookup = { groups: [{ value: 'COMPRESR', codes: [{ code: '0001', text: 'Air Filter' }, { code: '0003', text: 'Bearing' }] }] };
describe('Object Part Item Text auto-fill', () => {
  it('returns the selected code description', () => expect(f4CodeText(lookup, 'COMPRESR', '0001')).toBe('Air Filter'));
  it('returns blank for unknown code', () => expect(f4CodeText(lookup, 'COMPRESR', '9999')).toBe(''));
});
