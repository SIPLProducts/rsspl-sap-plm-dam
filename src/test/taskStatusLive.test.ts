import { describe, it, expect } from 'vitest';
import { notificationEditRows } from '@/lib/sapNotificationEdit';
import { taskStatusText } from '@/lib/notificationTaskStatus';
describe('live task status', () => {
  it('reads taskStatus', () => {
    const payload = [{ notificationNumber: '130000000002', notification: { qmnum: '130000000002' }, task: [{ taskSortNo: 1, taskCodegrp: 'COMPRESR', taskCode: '0005', taskCodeText: 'Check Rotor Clearance', taskStatus: 'TSCO' }] }];
    const rows = notificationEditRows(payload, '130000000002');
    console.log(JSON.stringify(rows));
    const task = (rows[0].TASK as Record<string, unknown>[])[0];
    expect(taskStatusText(task)).toBe('TSCO');
  });
});
