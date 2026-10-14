import { describe, it, expect } from 'vitest';
import { fillNotificationSortNumbers } from '@/lib/notificationSortNumbers';
describe('fillNotificationSortNumbers', () => {
  it('keeps SAP numbers and fills blanks after the highest one', () => {
    expect(fillNotificationSortNumbers([{ ITEM_SORT_NO: '0002' }, { ITEM_SORT_NO: '', TEXT: 'a' }], 'ITEM_SORT_NO').map(r => r.ITEM_SORT_NO)).toEqual(['0002', '0003']);
  });
  it('numbers new rows from 1 when none exist', () => {
    expect(fillNotificationSortNumbers([{ TASK_SORT_NO: '', T: 'a' }, { TASK_SORT_NO: '', T: 'b' }], 'TASK_SORT_NO').map(r => r.TASK_SORT_NO)).toEqual(['1', '2']);
  });
});

describe('item QLFDPOS numbering', () => {
  it('fills blank item positions and keeps existing ones', async () => {
    const { fillNotificationSortNumbers } = await import('@/lib/notificationSortNumbers');
    const out = fillNotificationSortNumbers([{ QLFDPOS: '0001', OTGRP: 'A' }, { QLFDPOS: '', OTGRP: 'B' }], 'QLFDPOS');
    expect(out.map(r => r.QLFDPOS)).toEqual(['0001', '0002']);
    expect(fillNotificationSortNumbers([{ qlfdpos: '', fetxt: 'x' }], 'QLFDPOS')).toEqual([{ qlfdpos: '1', fetxt: 'x' }]);
  });
});
