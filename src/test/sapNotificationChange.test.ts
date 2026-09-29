import { describe, expect, it } from 'vitest';
import { buildChangeNotificationPayload, getSapBusinessResult, preserveConfiguredBlankNotificationFields } from '@/lib/sapNotificationChange';

const change = {
  QMNUM: '110000000034', QMART: 'R1', QMTXT: '', TPLNR: '', EQUNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '',
  MSAUS: '', DOWNTIME: '', QMNAM: '', PRIOK: '', QMDAT: '', MZEIT: '', STRMN: '', LTRMN: '', DESSTTIME: '',
  DESENDTM: '', AUSVN: '', ENDMLFNDATE: '', STRMLFNTIME: '', ENDMLFNTIME: '',
  ITEMS: [{ QLFDPOS: '0001', FETXT: '', OTGRP: '', OTEIL: '', FEGRP: '', FECOD: '', SAP_ONLY: 'keep' }],
  CAUSE: [{ CAUSETEXT: '', CAUSE_CODEGRP: '', CAUSE_CODE: '', ITEM_SORT_NO: '0001' }],
  TASK: [{ TASK_SORT_NO: '0001', TASK_TEXT: '', TASK_CODEGRP: '', TASK_CODE: '' }],
  ACTIVITY: [{ ITEM_SORT_NO: '0001', ACTTEXT: '', ACT_CODEGRP: '', ACT_CODE: '' }],
};
const config = { bodyTemplate: JSON.stringify({ CHANGE: change }), bodyRootKey: '' };

describe('Change Notification SAP contract', () => {
  it('preserves every configured key, casing, nested section, and row metadata', () => {
    const payload = buildChangeNotificationPayload(config, { change: {
      qmnum: '110000000099', qmtxt: 'Updated', downtime: '4', dessttime: '08:00:00', endmlfndate: '2026-09-29',
      items: [{ qlfdpos: '0002', fetxt: 'Filter' }],
      cause: [{ causetext: 'Blocked' }], task: [{ task_text: 'Inspect' }], activity: [{ acttext: 'Clean' }],
      NOT_CONFIGURED: 'drop',
    } }) as { CHANGE: Record<string, any> };
    expect(Object.keys(payload.CHANGE)).toEqual(Object.keys(change));
    expect(payload.CHANGE.QMNUM).toBe('110000000099');
    expect(payload.CHANGE.DESSTTIME).toBe('080000');
    expect(payload.CHANGE.ENDMLFNDATE).toBe('20260929');
    expect(payload.CHANGE.ITEMS[0]).toEqual({ QLFDPOS: '0002', FETXT: 'Filter', OTGRP: '', OTEIL: '', FEGRP: '', FECOD: '', SAP_ONLY: 'keep' });
    expect(payload.CHANGE.CAUSE[0].CAUSETEXT).toBe('Blocked');
    expect(payload.CHANGE.TASK[0].TASK_TEXT).toBe('Inspect');
    expect(payload.CHANGE.ACTIVITY[0].ACTTEXT).toBe('Clean');
    expect(payload.CHANGE.NOT_CONFIGURED).toBeUndefined();
  });

  it('interprets the supplied SAP success response dynamically', () => {
    const response = [{ MSGTXT: 'Notification 110000000034 updated successfully.', NUMBER: '200', STATUS: 'TRUE' }];
    expect(getSapBusinessResult(response)).toMatchObject({ success: true, failed: false, number: '200', status: 'TRUE', message: response[0].MSGTXT });
  });

  it('keeps configured blanks for untouched live display values while allowing real edits', () => {
    const configured = { TPLNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '', QMTXT: 'Compressor issue' };
    const live = { TPLNR: '1100-RDFPIT', INGRP: 'OPR', IWERK: '3750', GEWRK: '10001957', SWERK: '3750', QMTXT: 'Compressor issue' };
    const untouched = preserveConfiguredBlankNotificationFields(configured, live, live);

    expect(untouched).toMatchObject({ TPLNR: '', INGRP: '', IWERK: '', GEWRK: '', SWERK: '', QMTXT: 'Compressor issue' });
    expect(preserveConfiguredBlankNotificationFields(configured, live, { ...live, GEWRK: '3750EL' }).GEWRK).toBe('3750EL');
  });
});