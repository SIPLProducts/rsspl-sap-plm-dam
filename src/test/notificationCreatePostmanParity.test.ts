import { describe, expect, it } from 'vitest';
import { buildCreateNotificationPayload, getSapCreateNotificationBusinessResult } from '@/lib/sapNotificationCreate';
import { fillNotificationSortNumbers } from '@/lib/notificationSortNumbers';

const template = {
  ACTION: 'CREATE', QMART: '', QMTXT: '', EQUNR: '', MSAUS: '', PRIOK: '', LONG_TEXT: '', QLFDPOS: 0,
  ITEMS: [{ QLFDPOS: '1', OTGRP: 'COMPRESR', OTEIL: '0001', FETXT: 'x' }],
  CAUSE: [{ ITEM_SORT_NO: '1', CAUSE_CODEGRP: 'COMPRESR', CAUSE_CODE: '0001' }],
  TASK: [{ TASK_SORT_NO: '1', TASK_CODEGRP: 'COMPRESR', TASK_CODE: '0001' }],
  ACTIVITY: [{ ITEM_SORT_NO: '1', ACT_CODEGRP: 'COMPRESR', ACT_CODE: '0001', ACT_CODE_TEXT: 'Clean Filter' }],
};

describe('Create matches the working Postman request', () => {
  it('sends blank rows instead of configured sample rows', () => {
    const body = buildCreateNotificationPayload({ bodyTemplate: JSON.stringify(template), bodyRootKey: '' } as never, {
      QMART: 'R1', QMTXT: 'Testing notification creation', EQUNR: '100000004', MSAUS: 'X', PRIOK: '2', LONG_TEXT: 'COMPRESSOR ISSUE',
    });
    expect(body).toMatchObject({ ACTION: 'CREATE', QMART: 'R1', EQUNR: '100000004', QLFDPOS: 0 });
    expect(body.ITEMS).toEqual([{ QLFDPOS: '', OTGRP: '', OTEIL: '', FETXT: '' }]);
    expect(body.ACTIVITY).toEqual([{ ITEM_SORT_NO: '', ACT_CODEGRP: '', ACT_CODE: '', ACT_CODE_TEXT: '' }]);
    expect(JSON.stringify(body)).not.toContain('COMPRESR');
  });

  it('numbers only rows with data', () => {
    expect(fillNotificationSortNumbers([{ QLFDPOS: '', FETXT: '' }], 'QLFDPOS')[0].QLFDPOS).toBe('');
    expect(fillNotificationSortNumbers([{ QLFDPOS: '', FETXT: 'a' }], 'QLFDPOS')[0].QLFDPOS).toBe('1');
  });

  it('confirms the Postman success response', () => {
    const r = getSapCreateNotificationBusinessResult(JSON.stringify({ STATUS: 'TRUE', MESSAGE: 'Notification 110000000467 created successfully.', NOTIFICATION_NUMBER: '110000000467' }));
    expect(r.success).toBe(true);
    expect(r.number).toBe('110000000467');
  });
});
