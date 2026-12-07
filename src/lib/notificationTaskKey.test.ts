import { describe, it, expect } from 'vitest';
import { notificationTaskKey, parseNotificationTaskKey, selectedTaskIdsForRows } from './notificationTaskSelection';
const rows = [{ ITEM_SORT_NO: '0001', TASK_SORT_NO: '0001', TASK_STATUS: 'TSCO' }, { ITEM_SORT_NO: '0002', TASK_SORT_NO: '0001', TASK_STATUS: 'TSRL' }];
const keys = rows.map(notificationTaskKey);
describe('task identity', () => {
  it('ticking only the item 2 row targets item 2 task 1', () => {
    expect(selectedTaskIdsForRows(keys, [1]).map(parseNotificationTaskKey)).toEqual([{ item: '2', task: '1' }]);
  });
  it('ticking both rows sharing task 1 gives two separate targets', () => {
    expect(selectedTaskIdsForRows(keys, [0, 1])).toEqual(['1/1', '2/1']);
  });
});
