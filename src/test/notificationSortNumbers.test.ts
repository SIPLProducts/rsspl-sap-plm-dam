import { describe, it, expect } from 'vitest';
import { fillNotificationSortNumbers, prepareNotificationActivities } from '@/lib/notificationSortNumbers';
import { shapeCreateNotificationPayload } from '@/lib/sapNotificationCreate';
import { shapeChangeNotificationPayload } from '@/lib/sapNotificationChange';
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

describe('Activity form save numbering', () => {
  const project = (mode: string, rows: Record<string, unknown>[]) => {
    const ACTIVITY = prepareNotificationActivities(rows);
    return (mode === 'Create'
      ? shapeCreateNotificationPayload({ ACTIVITY })
      : shapeChangeNotificationPayload({ CHANGE: { ACTIVITY } }).CHANGE) as { ACTIVITY: Record<string, unknown>[] };
  };

  it.each(['Create', 'Change'])('%s saves new Activity item numbers 1, 2, 3 with Act Sort No 1', mode => {
    const rows = Array.from({ length: 3 }, (_, i) => ({ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACT_CODEGRP: 'G', ACT_CODE: String(i + 1) }));
    const out = project(mode, rows).ACTIVITY;
    expect(out.map(row => row.ITEM_SORT_NO)).toEqual(['0001', '0002', '0003']);
    expect(out.map(row => row.ACT_SORT_NO)).toEqual(['0001', '0001', '0001']);
    expect(out.map(row => row.ACT_CODE)).toEqual(['1', '2', '3']);
    expect(rows.every(row => row.ITEM_SORT_NO === '' && row.ACT_SORT_NO === '')).toBe(true);
  });

  it.each(['Create', 'Change'])('%s preserves saved SAP identities and numbers added Activities after them', mode => {
    const out = project(mode, [{ ITEM_SORT_NO: '0004', ACT_SORT_NO: '0007', ACT_CODE: 'A' }, { ITEM_SORT_NO: '', ACT_SORT_NO: '', ACT_CODE: 'B' }]).ACTIVITY;
    expect(out.map(row => [row.ITEM_SORT_NO, row.ACT_SORT_NO])).toEqual([['0004', '0007'], ['0005', '0001']]);
  });

  it('handles absent and mixed-case keys without duplicates and keeps wholly blank rows blank', () => {
    expect(prepareNotificationActivities([{ item_sort_no: '', act_sort_no: '', act_code: 'A' }]))
      .toEqual([{ item_sort_no: '1', act_sort_no: '1', act_code: 'A' }]);
    expect(prepareNotificationActivities([{ ACT_CODE: 'A' }])).toEqual([{ ACT_CODE: 'A', ITEM_SORT_NO: '1', ACT_SORT_NO: '1' }]);
    expect(prepareNotificationActivities([{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACT_CODE: '' }]))
      .toEqual([{ ITEM_SORT_NO: '', ACT_SORT_NO: '', ACT_CODE: '' }]);
  });

  it.each(['Create', 'Change'])('%s keeps already saved zero values untouched rather than silently relinking them', mode => {
    expect(project(mode, [{ ITEM_SORT_NO: '0000', ACT_SORT_NO: '0007', ACT_CODE: 'A' }]).ACTIVITY[0])
      .toMatchObject({ ITEM_SORT_NO: '0000', ACT_SORT_NO: '0007' });
  });
});
