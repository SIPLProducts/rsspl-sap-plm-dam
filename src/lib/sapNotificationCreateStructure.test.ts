import { describe, it, expect } from 'vitest';
import sample from './__fixtures__/notificationCreateSample.json';
import { shapeCreateNotificationPayload, CREATE_NOTIFICATION_STRUCTURE } from './sapNotificationCreate';

describe('Create Notification payload structure', () => {
  it('keeps the required sample keys and values', () => {
    const out = shapeCreateNotificationPayload(sample) as any;
    expect(Object.keys(out)).toEqual([...CREATE_NOTIFICATION_STRUCTURE.header, 'ITEMS', 'CAUSE', 'TASK', 'ACTIVITY']);
    expect(out.REVISION).toBe('PM2026');
    expect(out.ITEMS).toEqual(sample.ITEMS);
    expect(out.TASK[2].ITEM_SORT_NO).toBe('');
    expect(out.ACTIVITY).toEqual(sample.ACTIVITY);
  });
  it('maps screen aliases and drops screen-only keys', () => {
    const out = shapeCreateNotificationPayload({ AUZTV: '10:40:20', DOWNTIME: '5', ACTIVITY: [{ ITEM_SORT_NO: '3', ACT_CODE: 'A' }], TASK: [{ TASK_SORT_NO: '1', TASK_TEXT: 'x' }] }) as any;
    expect(out.STRMLFNTIME).toBe('104020');
    expect(out).not.toHaveProperty('DOWNTIME');
    expect(out).not.toHaveProperty('AUZTV');
    expect(out.ACTIVITY[0]).toMatchObject({ ACT_SORT_NO: '0003', ITEM_SORT_NO: '' });
    expect(out.TASK[0]).not.toHaveProperty('TASK_TEXT');
  });
});
