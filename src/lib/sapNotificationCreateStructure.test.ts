import { describe, it, expect } from 'vitest';
import sample from './__fixtures__/notificationCreateSample.json';
import { shapeCreateNotificationPayload, CREATE_NOTIFICATION_STRUCTURE } from './sapNotificationCreate';

describe('Create Notification payload structure', () => {
  it('keeps the required sample keys and values', () => {
    const out = shapeCreateNotificationPayload(sample) as any;
    expect(Object.keys(out)).toEqual([...CREATE_NOTIFICATION_STRUCTURE.header, 'ITEMS', 'CAUSE', 'TASK', 'ACTIVITY']);
    expect(out.REVISION).toBe('PM2026');
    expect(out.ITEMS).toEqual(sample.ITEMS.map((r: any, i: number) => ({ ...r, DAMAGE_ITEM_SORT: String(Number(r.QLFDPOS) || i + 1) })));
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

import { describe as d2, it as i2, expect as e2 } from 'vitest';
import { shapeCreateNotificationPayload as shapeC } from './sapNotificationCreate';
import { shapeChangeNotificationPayload as shapeCh } from './sapNotificationChange';
d2('Company Code and sort numbers', () => {
  const body = { BUKRS: '3116', ITEMS: [{ QLFDPOS: '0001', OTGRP: 'COMPRESR' }], CAUSE: [{ ITEM_SORT_NO: '1', CAUSE_CODE: '0001' }, { ITEM_SORT_NO: '1', CAUSE_CODE: '0002' }] };
  i2('create sends BUKRS, DAMAGE_ITEM_SORT and CAUSE_SORT_NO', () => {
    const out = shapeC(body) as any;
    e2(out.BUKRS).toBe('3116'); e2(out.ITEMS[0].DAMAGE_ITEM_SORT).toBe('1');
    e2(out.CAUSE.map((c: any) => c.CAUSE_SORT_NO)).toEqual(['0001', '0002']);
  });
  i2('change sends BUKRS, DAMAGE_ITEM_SORT and CAUSE_SORT_NO', () => {
    const out = (shapeCh({ CHANGE: { QMNUM: '1', ...body } }) as any).CHANGE;
    e2(out.BUKRS).toBe('3116'); e2(out.ITEMS[0].DAMAGE_ITEM_SORT).toBe('1');
    e2(out.CAUSE.map((c: any) => c.CAUSE_SORT_NO)).toEqual(['0001', '0002']);
  });
});
