import { describe, expect, it } from 'vitest';
import { buildCreateNotificationPayload, extractCreatedNotificationNumber, getSapCreateNotificationBusinessResult } from '@/lib/sapNotificationCreate';

const template = {
  QMART: 'R1', QMTXT: '', DOWNTIME: '', DESSTTIME: '', ENDMLFNDATE: '',
  ITEMS: [{ QLFDPOS: '0001', FETXT: '', SAP_ONLY: 'keep' }],
  CAUSE: [{ CAUSETEXT: '', CAUSE_CODE: '' }],
  TASK: [{ TASK_SORT_NO: '0001', TASK_TEXT: '' }],
  ACTIVITY: [{ ITEM_SORT_NO: '0001', ACTTEXT: '' }],
};
const config = { bodyTemplate: JSON.stringify(template), bodyRootKey: '' };

describe('Create Notification SAP contract', () => {
  it('preserves configured keys and casing while overlaying all nested screen values', () => {
    const payload = buildCreateNotificationPayload(config, {
      qmart: 'R6', QMTXT: 'Compressor issue', DOWNTIME: '4', DESSTTIME: '08:00:00', ENDMLFNDATE: '2026-09-29',
      ITEMS: [{ QLFDPOS: '0002', FETXT: 'Filter' }],
      CAUSE: [{ CAUSETEXT: 'Blocked', CAUSE_CODE: '01' }],
      TASK: [{ TASK_SORT_NO: '0002', TASK_TEXT: 'Inspect' }],
      ACTIVITY: [{ ITEM_SORT_NO: '0002', ACTTEXT: 'Clean' }],
      NOT_CONFIGURED: 'drop',
    }) as Record<string, any>;

    expect(Object.keys(payload)).toEqual(Object.keys(template));
    expect(payload.QMART).toBe('R6');
    expect(payload.DESSTTIME).toBe('080000');
    expect(payload.ENDMLFNDATE).toBe('20260929');
    expect(payload.ITEMS[0]).toEqual({ QLFDPOS: '0002', FETXT: 'Filter', SAP_ONLY: 'keep' });
    expect(payload.CAUSE[0].CAUSETEXT).toBe('Blocked');
    expect(payload.TASK[0].TASK_TEXT).toBe('Inspect');
    expect(payload.ACTIVITY[0].ACTTEXT).toBe('Clean');
    expect(payload.NOT_CONFIGURED).toBeUndefined();
  });

  it('reads the supplied object response fields', () => {
    const response = { STATUS: 'TRUE', MESSAGE: 'Notification 110000000150 created successfully.', NOTIFICATION_NUMBER: '110000000150', NOTIFICATION_STATUS: 'OSNO', CREATED_BY: 'SARVIINFO4' };
    expect(getSapCreateNotificationBusinessResult(response)).toMatchObject({
      success: true, failed: false, message: response.MESSAGE, number: '110000000150', notificationStatus: 'OSNO', createdBy: 'SARVIINFO4',
    });
    expect(extractCreatedNotificationNumber(response)).toBe('110000000150');
  });

  it('keeps compatibility with the existing array response', () => {
    const response = [{ MSGTXT: 'Notification 10000447 created successfully', NUMBER: '200', STATUS: 'TRUE' }];
    expect(getSapCreateNotificationBusinessResult(response)).toMatchObject({ success: true, failed: false, number: '10000447' });
  });
});