import { describe, it, expect } from 'vitest';
import { sameNotificationId } from './notificationId';
import { shapeChangeNotificationPayload } from './sapNotificationChange';
describe('Person Responsible for Tech. Inspection', () => {
  it('matches padded and unpadded notification numbers', () => { expect(sameNotificationId('120000000050', '000120000000050')).toBe(true); });
  it('does not match empty or different numbers', () => { expect(sameNotificationId('', '')).toBe(false); expect(sameNotificationId('120000000050', '120000000051')).toBe(false); });
  it('sends typed vinaykumara as inspk', () => {
    const out = shapeChangeNotificationPayload({ CHANGE: { inspk: 'vinaykumara' } }, { inspk: '' }) as { CHANGE: Record<string, unknown> };
    expect(out.CHANGE.inspk).toBe('vinaykumara');
  });
  it('cuts inspk to 12 characters', () => {
    const out = shapeChangeNotificationPayload({ CHANGE: { inspk: 'abcdefghijklmnop' } }, { inspk: '' }) as { CHANGE: Record<string, unknown> };
    expect(out.CHANGE.inspk).toBe('abcdefghijkl');
  });
});
