import { describe, expect, it } from 'vitest';
import { notificationItemOrder } from '@/lib/notificationItemOrder';
describe('Notification display ordering', () => {
  it('sorts numerically without mutating rows or identifiers', () => {
    const rows = [{ QLFDPOS: '10' }, { QLFDPOS: '0002' }, { QLFDPOS: '1' }];
    const before = JSON.stringify(rows);
    const ordered = notificationItemOrder(rows, 'QLFDPOS');
    expect(ordered.map(entry => entry.originalIndex)).toEqual([2, 1, 0]);
    expect(ordered[1].row).toBe(rows[1]);
    expect(JSON.stringify(rows)).toBe(before);
  });
  it('keeps ties stable and new/invalid rows at the end', () => {
    const rows = [{ item_sort_no: '' }, { item_sort_no: '02' }, { item_sort_no: '2' }, { item_sort_no: 'invalid' }];
    expect(notificationItemOrder(rows, 'ITEM_SORT_NO').map(entry => entry.originalIndex)).toEqual([1, 2, 0, 3]);
  });
  it('preserves cause links after display deletion and addition', () => {
    const rows = [{ ITEM_SORT_NO: '10' }, { ITEM_SORT_NO: '2' }];
    const remaining = rows.filter((_, index) => index !== notificationItemOrder(rows, 'ITEM_SORT_NO')[0].originalIndex);
    remaining.push({ ITEM_SORT_NO: '' });
    expect(notificationItemOrder(remaining, 'ITEM_SORT_NO').map(({ row }, index) => [index + 1, row.ITEM_SORT_NO])).toEqual([[1, '10'], [2, '']]);
  });
});
