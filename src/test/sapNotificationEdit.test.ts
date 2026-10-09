import { describe, expect, it } from 'vitest';
import { notificationEditRows, selectedNotificationEditRows } from '@/lib/sapNotificationEdit';
import { normalizeNotificationRows } from '@/lib/sapNotifications';

describe('Notification Edit source normalization', () => {
  it('preserves nested fields, metadata, empty collections and dynamic fields without defaults', () => {
    const row = { notificationNumber: '000000000456', notification: { qmart: 'M2', qmtxt: 'Pump', items: [{ qlfdpos: '0002', hidden: 'retain' }], cause: [], task: [{ task_sort_no: '0003', hidden: 'keep' }], activity: [], custom: 'live', qmdat: '20261009' } };
    expect(notificationEditRows([row], '456')).toEqual([{ NOTIFICATIONNUMBER: '000000000456', QMNUM: '000000000456', QMART: 'M2', QMTXT: 'Pump', ITEMS: [{ QLFDPOS: '0002', HIDDEN: 'retain' }], CAUSE: [], TASK: [{ TASK_SORT_NO: '0003', HIDDEN: 'keep' }], ACTIVITY: [], CUSTOM: 'live', QMDAT: '20261009' }]);
    expect(row.notification.items[0].hidden).toBe('retain');
  });
  it('retains every original flat item row after list deduplication', () => {
    const rows = [{ QMNUM: '000456', QMTXT: 'Pump', QLFDPOS: '0001', FETXT: 'First', HIDDEN: 'a' }, { QMNUM: '000456', QMTXT: 'Pump', QLFDPOS: '0002', FETXT: 'Second', HIDDEN: 'b' }];
    const selected = normalizeNotificationRows(JSON.stringify(rows))[0];
    expect(selectedNotificationEditRows(selected, '456')).toEqual(rows);
    expect(selected?.Items).toHaveLength(2);
  });
  it('rejects mismatched records, conflicting nested IDs and demo-only data', () => {
    expect(selectedNotificationEditRows({ NotificationNumber: '123', SapResponse: { QMNUM: '456' } }, '456')).toEqual([]);
    expect(selectedNotificationEditRows({ NotificationNumber: '456', Description: 'Demo' }, '456')).toEqual([]);
    expect(notificationEditRows([{ notificationNumber: '456', notification: { QMNUM: '123' } }], '456')).toEqual([]);
    expect(notificationEditRows([{ QMNUM: '000000' }], '0')).toEqual([]);
  });
  it('supports legacy envelopes and direct single records', () => {
    const row = { QMNUM: '000456', QMTXT: 'Pump' };
    for (const payload of [[row], { d: { results: [row] } }, { results: [row] }, { value: [row] }, { data: [row] }, row]) expect(notificationEditRows(payload, '456')).toEqual([row]);
  });
});