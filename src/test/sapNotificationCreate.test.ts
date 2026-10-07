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
describe('Create Notification new request fields', () => {
  it('sends ACTION CREATE, preserves configured new fields, and keeps new row keys', () => {
    const newTemplate = {
      ACTION: '', QMART: '', QMTXT: '', TPLNR: '', EQUNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '',
      MSAUS: '', QMNAM: '', PRIOK: '', USER_RESPONSIBLE: 'CONFIGURED_USER', QMDAT: '', MZEIT: '', STRMN: '', LTRMN: '',
      DESSTTIME: '', DESENDTM: '', AUSVN: '', ENDMLFENDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '',
      LONG_TEXT: 'CONFIGURED LONG TEXT', EFFECT: '2',
      ITEMS: [{ QLFDPOS: '', OTGRP: '', OTEIL: '', ITEM_CODE_TEXT: '', FEGRP: '', FECOD: '', DAMAGE_CODE_TEXT: '', FETXT: '' }],
      CAUSE: [{ ITEM_SORT_NO: '', CAUSE_CODEGRP: '', CAUSE_CODE: '', CAUSE_CODE_TEXT: '' }],
      TASK: [{ TASK_SORT_NO: '', TASK_CODEGRP: '', TASK_CODE: '', TASK_CODE_TEXT: '', TASK_STATUS: '' }],
      ACTIVITY: [{ ITEM_SORT_NO: '', ACT_CODEGRP: '', ACT_CODE: '', ACT_CODE_TEXT: '' }],
    };
    const newConfig = { bodyTemplate: JSON.stringify(newTemplate), bodyRootKey: '' };
    const payload = buildCreateNotificationPayload(newConfig, {
      ACTION: 'CREATE', QMART: 'R1', QMTXT: 'Testing notification creation', EQUNR: '100000004', MSAUS: 'X', PRIOK: '2',
      ITEMS: [{ QLFDPOS: '1', OTGRP: 'COMPRESR', OTEIL: '0001', FEGRP: 'COMPRESR', FECOD: '0001' }],
      CAUSE: [{ ITEM_SORT_NO: '1', CAUSE_CODEGRP: 'COMPRESR', CAUSE_CODE: '0001' }],
      TASK: [{ TASK_SORT_NO: '1', TASK_CODEGRP: 'COMPRESR', TASK_CODE: '0001' }],
      ACTIVITY: [{ ITEM_SORT_NO: '1', ACT_CODEGRP: 'COMPRESR', ACT_CODE: '0001' }],
    }) as Record<string, any>;

    expect(Object.keys(payload)).toEqual(Object.keys(newTemplate));
    expect(payload.ACTION).toBe('CREATE');
    expect(payload.LONG_TEXT).toBe('CONFIGURED LONG TEXT');
    expect(payload.EFFECT).toBe('2');
    expect(payload.USER_RESPONSIBLE).toBe('CONFIGURED_USER');
    expect(payload.ITEMS[0]).toMatchObject({ QLFDPOS: '1', OTGRP: 'COMPRESR', ITEM_CODE_TEXT: '', DAMAGE_CODE_TEXT: '' });
    expect(payload.CAUSE[0]).toMatchObject({ CAUSE_CODE: '0001', CAUSE_CODE_TEXT: '' });
    expect(payload.TASK[0]).toMatchObject({ TASK_CODE: '0001', TASK_CODE_TEXT: '', TASK_STATUS: '' });
    expect(payload.ACTIVITY[0]).toMatchObject({ ACT_CODE: '0001', ACT_CODE_TEXT: '' });
  });
});
