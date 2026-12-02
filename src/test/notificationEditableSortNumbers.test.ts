import { describe, it, expect } from 'vitest';
import { fillNotificationSortNumbers } from '@/lib/notificationSortNumbers';

describe('editable notification sort numbers', () => {
  it('keeps a user-edited TASK_SORT_NO', () => {
    const rows = fillNotificationSortNumbers([{ TASK_SORT_NO: '7', TASK_CODE: '0001' }], 'TASK_SORT_NO');
    expect(rows[0].TASK_SORT_NO).toBe('7');
  });
  it('keeps a user-edited activity ITEM_SORT_NO and fills blanks after it', () => {
    const rows = fillNotificationSortNumbers([{ ITEM_SORT_NO: '5', ACT_CODE: 'A' }, { ITEM_SORT_NO: '', ACT_CODE: 'B' }], 'ITEM_SORT_NO');
    expect(rows.map(r => r.ITEM_SORT_NO)).toEqual(['5', '6']);
  });
});
