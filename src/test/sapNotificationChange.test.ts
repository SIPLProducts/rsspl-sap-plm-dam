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
    } }) as { CHANGE: Record<string, any> };
    expect(Object.keys(payload.CHANGE)).toEqual([...Object.keys(change), 'ZUSER_ID']);
    expect(payload.CHANGE.QMNUM).toBe('110000000099');
    expect(payload.CHANGE.DESSTTIME).toBe('080000');
    expect(payload.CHANGE.ENDMLFNDATE).toBe('20260929');
    expect(payload.CHANGE.ITEMS[0]).toEqual({ QLFDPOS: '0002', FETXT: 'Filter', OTGRP: '', OTEIL: '', FEGRP: '', FECOD: '', SAP_ONLY: 'keep' });
    expect(payload.CHANGE.CAUSE[0].CAUSETEXT).toBe('Blocked');
    expect(payload.CHANGE.TASK[0].TASK_TEXT).toBe('Inspect');
    expect(payload.CHANGE.ACTIVITY[0].ACTTEXT).toBe('Clean');
    expect(payload.CHANGE.NOT_CONFIGURED).toBeUndefined();
  });

  it('includes newly added API request fields that the configured template predates', () => {
    const payload = buildChangeNotificationPayload(config, {
      CHANGE: {
        QMNUM: '110000000370',
        EQUNR: '100000004',
        QMTXT: 'Update compressor issue',
        PRIOK: '2',
        MSAUS: 'X',
        STRMN: '2026-10-04',
        DESSTTIME: '10:30:00',
        LTRMN: '2026-10-05',
        DESENDTM: '17:00:00',
        AUSVN: '2026-10-04',
        ENDMLFNDATE: '2026-10-04',
        AUZTV: '10:30:00',
        ENDMLFNTIME: '12:00:00',
        LONG_TEXT: 'Compressor Issue Too Long',
        USER_RESPONSIBLE: 'TECH01',
      },
    }) as { CHANGE: Record<string, any> };

    expect(payload.CHANGE.QMNUM).toBe('110000000370');
    expect(payload.CHANGE.DESSTTIME).toBe('103000');
    expect(payload.CHANGE.DESENDTM).toBe('170000');
    expect(payload.CHANGE.STRMN).toBe('20261004');
    expect(payload.CHANGE.LTRMN).toBe('20261005');
    expect(payload.CHANGE.ENDMLFNDATE).toBe('20261004');
    expect(payload.CHANGE.AUZTV).toBe('103000');
    expect(payload.CHANGE.ENDMLFNTIME).toBe('120000');
    expect(payload.CHANGE.LONG_TEXT).toBe('Compressor Issue Too Long');
    expect(payload.CHANGE.USER_RESPONSIBLE).toBe('TECH01');
    // Configured template keys and collections remain intact.
    expect(payload.CHANGE.ITEMS[0].SAP_ONLY).toBe('keep');
    expect(payload.CHANGE.CAUSE[0].ITEM_SORT_NO).toBe('0001');
  });

  it('does not add incoming array or object keys that the template lacks', () => {
    const payload = buildChangeNotificationPayload(config, {
      CHANGE: { QMNUM: '110000000370', NEW_COLLECTION: [{ A: '1' }], NEW_OBJECT: { B: '2' } },
    }) as { CHANGE: Record<string, any> };
    expect(payload.CHANGE.NEW_COLLECTION).toBeUndefined();
    expect(payload.CHANGE.NEW_OBJECT).toBeUndefined();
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
import { blankChangeTemplateShape, liveValuesForSampleFields } from '@/lib/sapNotificationChange';
describe('Change template sample values', () => {
  it('blanks sample leaves while keeping shape', () => {
    expect(blankChangeTemplateShape({ CHANGE: { QMTXT: 'Updated', ITEMS: [{ OTGRP: 'X' }, { OTGRP: 'Y' }] } }))
      .toEqual({ CHANGE: { QMTXT: '', ITEMS: [{ OTGRP: '' }] } });
  });
  it('replaces sample values with live values only', () => {
    expect(liveValuesForSampleFields({ EFFECT: '2', TPLNR: '', LONG_TEXT: 'x' }, { effect: '5', TPLNR: 'A' }))
      .toEqual({ EFFECT: '5', LONG_TEXT: '' });
  });
  it('sends empty arrays instead of template sample rows', () => {
    const cfg = { bodyTemplate: JSON.stringify(blankChangeTemplateShape({ CHANGE: { QMNUM: '', TASK: [{ TASK_CODE: '0002' }] } })), bodyRootKey: '' };
    expect(buildChangeNotificationPayload(cfg, { CHANGE: { QMNUM: '1', TASK: [] } })).toEqual({ CHANGE: { QMNUM: '1', TASK: [], ZUSER_ID: '' } });
  });
});
