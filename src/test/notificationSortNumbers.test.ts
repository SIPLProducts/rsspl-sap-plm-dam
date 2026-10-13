import { describe, it, expect } from 'vitest';
import { fillNotificationSortNumbers } from '@/lib/notificationSortNumbers';
describe('fillNotificationSortNumbers', () => {
  it('keeps SAP numbers and fills blanks after the highest one', () => {
    expect(fillNotificationSortNumbers([{ ITEM_SORT_NO: '0002' }, { ITEM_SORT_NO: '' }], 'ITEM_SORT_NO').map(r => r.ITEM_SORT_NO)).toEqual(['0002', '0003']);
  });
  it('numbers new rows from 1 when none exist', () => {
    expect(fillNotificationSortNumbers([{ TASK_SORT_NO: '' }, { TASK_SORT_NO: '' }], 'TASK_SORT_NO').map(r => r.TASK_SORT_NO)).toEqual(['1', '2']);
  });
});
