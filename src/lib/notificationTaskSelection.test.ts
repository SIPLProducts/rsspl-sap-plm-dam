import { describe, it, expect } from 'vitest';
import { notificationTaskExists, uniqueNotificationTaskIds } from './notificationTaskSelection';
describe('task selection with shared Task Sort Numbers', () => {
  it('allows selecting a number used by two tasks', () => { expect(notificationTaskExists(['1', '0001', '2'], '1')).toBe(true); });
  it('rejects a number not in the list', () => { expect(notificationTaskExists(['1'], '3')).toBe(false); });
  it('select all sends a shared number once', () => { expect(uniqueNotificationTaskIds(['1', '0001', '2'])).toEqual(['1', '2']); });
});
import { selectedTaskIdsForRows, toggleTaskRow } from './notificationTaskSelection';
describe('independent task row selection', () => {
  it('ticking row 2 of three rows sharing number 1 ticks only row 2', () => {
    const rows = toggleTaskRow([], 1, true);
    expect(rows).toEqual([1]);
    expect(selectedTaskIdsForRows(['1', '1', '1'], rows)).toEqual(['1']);
  });
  it('unticking one row leaves the others ticked', () => { expect(toggleTaskRow([0, 1, 2], 1, false)).toEqual([0, 2]); });
});
