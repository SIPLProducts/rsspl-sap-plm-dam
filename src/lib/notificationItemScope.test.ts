import { describe, it, expect } from 'vitest';
import { filterRowsForItem, itemKeyOf } from './notificationItemScope';
const tasks = [{ ITEM_SORT_NO: '0001', TASK_SORT_NO: '1' }, { ITEM_SORT_NO: '0002', TASK_SORT_NO: '2' }, { ITEM_SORT_NO: '', TASK_SORT_NO: '3' }, { ITEM_SORT_NO: '0001', TASK_SORT_NO: '4' }];
const entries = tasks.map((row, originalIndex) => ({ row, originalIndex }));
describe('item scope', () => {
  it('item 1 shows only tasks 1 and 4 with original indexes', () => {
    expect(filterRowsForItem(entries, itemKeyOf({ QLFDPOS: '0001' }, 0), 'TASK').map(e => e.originalIndex)).toEqual([0, 3]);
  });
  it('no selection shows every row including header-level', () => {
    expect(filterRowsForItem(entries, null, 'TASK')).toHaveLength(4);
  });
  it('unsaved item uses its display position', () => {
    expect(itemKeyOf({}, 1)).toBe('2');
  });
});
