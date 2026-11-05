import { describe, it, expect } from 'vitest';
import sample from './__fixtures__/notificationChangeSample.json';
import { shapeChangeNotificationPayload, CHANGE_NOTIFICATION_STRUCTURE } from './sapNotificationChange';

describe('Change Notification payload structure', () => {
  it('keeps the required sample structure exactly', () => {
    expect(shapeChangeNotificationPayload(sample)).toEqual(sample);
  });
  it('drops keys outside the structure and formats values', () => {
    const out = shapeChangeNotificationPayload({ CHANGE: { QMNUM: '615', TPLNR: 'X', STRMN: '2026-10-04', DESSTTIME: '10:30:00', ACTIVITY: [{ ITEM_SORT_NO: '2', ACT_CODE: 'A' }] } }).CHANGE as any;
    expect(Object.keys(out)).toEqual([...CHANGE_NOTIFICATION_STRUCTURE.header, 'ITEMS', 'TASK', 'CAUSE', 'ACTIVITY']);
    expect(out.QMNUM).toBe('000000000615');
    expect(out.STRMN).toBe('20261004');
    expect(out.DESSTTIME).toBe('103000');
    expect(out.ACTIVITY[0]).toMatchObject({ ACT_SORT_NO: '0002', ITEM_SORT_NO: '' });
  });
});
