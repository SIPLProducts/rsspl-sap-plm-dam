import { describe, it, expect } from 'vitest';
import { notificationTaskExists, uniqueNotificationTaskIds } from './notificationTaskSelection';
describe('task selection with shared Task Sort Numbers', () => {
  it('allows selecting a number used by two tasks', () => { expect(notificationTaskExists(['1', '0001', '2'], '1')).toBe(true); });
  it('rejects a number not in the list', () => { expect(notificationTaskExists(['1'], '3')).toBe(false); });
  it('select all sends a shared number once', () => { expect(uniqueNotificationTaskIds(['1', '0001', '2'])).toEqual(['1', '2']); });
});
