import { describe, it, expect } from 'vitest';
import { isNotificationCompleted } from '@/lib/notificationCompletedLock';
describe('isNotificationCompleted', () => {
  it('ORAS, NOCO is completed', () => expect(isNotificationCompleted('ORAS, NOCO')).toBe(true));
  it('OSNO is not', () => expect(isNotificationCompleted('OSNO')).toBe(false));
  it('ORAS is not', () => expect(isNotificationCompleted('ORAS')).toBe(false));
  it('Completed text is', () => expect(isNotificationCompleted('Completed')).toBe(true));
});
