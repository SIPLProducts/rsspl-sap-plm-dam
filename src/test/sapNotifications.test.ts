import { describe, expect, it } from 'vitest';
import {
  buildNotificationDisplayFields,
  formatNotificationDisplayValue,
  normalizeNotificationRows,
  notificationValueAtPath,
} from '@/lib/sapNotifications';

describe('normalizeNotificationRows', () => {
  it('preserves live postponed status instead of treating it as outstanding', () => {
    const rows = normalizeNotificationRows(JSON.stringify([{ notificationNumber: '160000001186', notificationStatus: 'NOPO', notification: { qmtxt: 'Live postponed notification' } }]));
    expect(rows[0].Status).toBe('NOPO');
    expect(rows[0].SapResponse?.notificationStatus).toBe('NOPO');
  });
  it('maps the nested Notification GET response into the existing list model', () => {
    const rows = normalizeNotificationRows(JSON.stringify([{
      notificationNumber: '160000000000',
      notificationStatus: 'OSNO',
      notification: {
        qmart: 'R6', qmtxt: 'Condition based Maintenance of Compressor', tplnr: '3750-RDFPIT',
        equnr: '100000052', ingrp: 'OPR', iwerk: '3750', gewrk: '10001958', swerk: '3750',
        msaus: '', downtime: 2.5, qmnam: '', priok: '', createdBy: 'SAPUSER', qmdat: '2026-09-25',
        mzeit: '16:11:13', strmn: '2026-09-25', ltrmn: '0000-00-00', dessttime: '16:11:13',
        desendtm: '00:00:00', ausvn: '0000-00-00', endmlfndate: '0000-00-00',
        strmlfntime: '00:00:00', endmlfntime: '00:00:00', items: [], cause: [], task: [], activity: [],
      },
    }]));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      NotificationNumber: '160000000000', Status: 'OSNO', NotificationType: 'R6',
      Description: 'Condition based Maintenance of Compressor', FunctionalLocation: '3750-RDFPIT',
      Equipment: '100000052', PlannerGroup: 'OPR', Plant: '3750', PlanningPlant: '3750',
      MaintenancePlant: '3750', WorkCenter: '10001958', Downtime: 2.5, CreatedBy: 'SAPUSER',
      ReportedDate: '2026-09-25', ReportedTime: '16:11:13', RequiredStartDate: '2026-09-25',
      RequiredEndDate: '', RequiredStartTime: '16:11:13', RequiredEndTime: '',
      MalfunctionStartDate: '', MalfunctionEndDate: '', MalfunctionStartTime: '', MalfunctionEndTime: '',
      Items: [], Causes: [], Tasks: [], Activities: [],
    });
  });

  it('retains nested collections and maps item keys case-insensitively', () => {
    const rows = normalizeNotificationRows(JSON.stringify([{
      notificationNumber: '00123', notificationStatus: 'NOPR', notification: {
        qmtxt: 'Nested collections', items: [{ qlfdpos: '2', fetxt: 'Seal', fecod: '01' }],
        cause: [{ causeText: 'Wear' }], task: [{ taskText: 'Replace' }], activity: [{ actText: 'Inspected' }],
      },
    }]));

    expect(rows[0].NotificationNumber).toBe('123');
    expect(rows[0].Items[0]).toMatchObject({ ItemNumber: '0002', ItemText: 'Seal', DamageCode: '01' });
    expect(rows[0].Causes).toEqual([{ causeText: 'Wear' }]);
    expect(rows[0].Tasks).toEqual([{ taskText: 'Replace' }]);
    expect(rows[0].Activities).toEqual([{ actText: 'Inspected' }]);
  });

  it('keeps supporting the previous flat SAP response', () => {
    const rows = normalizeNotificationRows(JSON.stringify([{
      QMNUM: '000200001522', TXT04: 'ORNO', QMART: 'F1', QMTXT: 'Flat response', IWERK: '3000',
      QMDAT: '20260925', MZEIT: '161113', QLFDPOS: 1, FETXT: 'Spent Oil', FECOD: '0013',
    }]));

    expect(rows[0]).toMatchObject({
      NotificationNumber: '200001522', Status: 'ORNO', NotificationType: 'F1', Description: 'Flat response',
      Plant: '3000', ReportedDate: '2026-09-25', ReportedTime: '16:11:13',
    });
    expect(rows[0].Items[0]).toMatchObject({ ItemNumber: '0001', ItemText: 'Spent Oil', DamageCode: '0013' });
  });

  it('shows returned fields in reply order using configured labels', () => {
    const rows = normalizeNotificationRows(JSON.stringify([{
      notificationNumber: '100',
      notificationStatus: 'OSNO',
      responseMessage: 'Loaded',
      notification: { qmtxt: 'Pump', customField: 'Dynamic', items: [{ fetxt: 'Seal' }] },
    }]));
    const fields = buildNotificationDisplayFields(rows, [
      { sapParameter: 'notificationNumber', uiFieldName: 'Notification No' },
      { sapParameter: 'notification.qmtxt', uiFieldName: 'Short Text' },
      { sapParameter: 'notification.items[]', uiFieldName: 'Items' },
    ]);

    expect(fields.map(field => field.uiFieldName)).toEqual(['Notification No', 'Notification Status', 'Response Message', 'Short Text', 'Custom Field', 'Items']);
    expect(fields.map(field => field.sapParameter)).toEqual(expect.arrayContaining([
      'notificationStatus', 'responseMessage', 'notification.customField',
    ]));
    expect(notificationValueAtPath(rows[0].SapResponse || {}, 'notification.CUSTOMFIELD')).toBe('Dynamic');
    expect(formatNotificationDisplayValue(notificationValueAtPath(rows[0].SapResponse || {}, 'notification.items[]')))
      .toBe('Fetxt: Seal');
  });

  it('maps the full create/display response payload with comma-separated status and all collections', () => {
    const rows = normalizeNotificationRows(JSON.stringify([{
      notificationNumber: '110000000424',
      notificationStatus: 'OSNO, OSTS',
      notification: {
        qmart: 'R1', qmtxt: 'Testing notification creation', tplnr: '1100-RDFPIT',
        equnr: '100000004', ingrp: 'OPR', iwerk: '3750', gewrk: '3750EL', swerk: '3750',
        msaus: 'X', downtime: 0, qmnam: '', priok: '2', userResponsible: '',
        qmdat: '2026-10-04', mzeit: '23:51:57', strmn: '2026-10-04', ltrmn: '2026-10-06',
        dessttime: '23:51:57', desendtm: '23:51:57', ausvn: '2026-10-04',
        endmlfndate: '0000-00-00', strmlfntime: '23:51:57', endmlfntime: '00:00:00',
        longText: '* 04.10.2026 23:51:57 INDIA  SARVIINFO4 (SARVIINFO4) * COMPRESSOR ISSUE',
        malfunctionTplnr: '1100-RDFPIT', malfunctionEquipment: '100000004', effect: '2',
        items: [{ qlfdpos: 1, otgrp: 'COMPRESR', oteil: '0001', itemCodeText: 'Air Filter', fegrp: 'COMPRESR', fecod: '0001', damageCodeText: 'Filter Choked', fetxt: '' }],
        cause: [{ itemSortNo: 1, causeCodegrp: 'COMPRESR', causeCode: '0001', causeCodeText: 'Excessive Dust Ingress' }],
        task: [{ taskSortNo: 1, taskCodegrp: 'COMPRESR', taskCode: '0001', taskCodeText: 'Inspect Filter' }],
        activity: [{ itemSortNo: 1, actCodegrp: 'COMPRESR', actCode: '0001', actCodeText: 'Clean Filter' }],
      },
    }]));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      NotificationNumber: '110000000424', Status: 'OSNO', NotificationType: 'R1',
      Priority: '2', WorkCenter: '3750EL', BreakdownIndicator: true,
      RequiredEndDate: '2026-10-06', MalfunctionStartDate: '2026-10-04',
      MalfunctionStartTime: '23:51:57', MalfunctionEndDate: '', MalfunctionEndTime: '',
      Effect: '2', MalfunctionFunctionalLocation: '1100-RDFPIT', MalfunctionEquipment: '100000004',
    });
    expect(rows[0].LongText).toContain('COMPRESSOR ISSUE');
    expect(rows[0].Causes[0]).toMatchObject({ causeCodeText: 'Excessive Dust Ingress' });
    expect(rows[0].Tasks[0]).toMatchObject({ taskCodeText: 'Inspect Filter' });
    expect(rows[0].Activities[0]).toMatchObject({ actCodeText: 'Clean Filter' });

    // Every new response field surfaces as a dynamic display column.
    const fields = buildNotificationDisplayFields(rows, []);
    expect(fields.map(field => field.sapParameter)).toEqual(expect.arrayContaining([
      'notificationNumber', 'notificationStatus', 'notification.qmart', 'notification.longText',
      'notification.effect', 'notification.malfunctionTplnr', 'notification.malfunctionEquipment',
      'notification.items[]', 'notification.cause[]', 'notification.task[]', 'notification.activity[]',
    ]));

    // Array columns render as readable dynamic summaries, not raw JSON.
    const itemsSummary = formatNotificationDisplayValue(
      notificationValueAtPath(rows[0].SapResponse || {}, 'notification.items[]'),
    );
    expect(itemsSummary).toContain('Damage Code Text: Filter Choked');
    expect(itemsSummary).not.toContain('[{');
    const causeSummary = formatNotificationDisplayValue(
      notificationValueAtPath(rows[0].SapResponse || {}, 'notification.cause[]'),
    );
    expect(causeSummary).toContain('Cause Code Text: Excessive Dust Ingress');
  });

  it('keeps all nested collections when duplicate notification rows are merged', () => {
    const rows = normalizeNotificationRows(JSON.stringify([
      { notificationNumber: '100', notification: { qmtxt: 'Pump', cause: [{ id: 1 }], task: [{ id: 1 }] } },
      { notificationNumber: '100', notification: { qmtxt: 'Pump', cause: [{ id: 2 }], task: [{ id: 2 }], extra: 'kept' } },
    ]));

    expect(rows).toHaveLength(1);
    expect(rows[0].Causes).toHaveLength(2);
    expect(rows[0].Tasks).toHaveLength(2);
    expect(notificationValueAtPath(rows[0].SapResponse || {}, 'notification.extra')).toBe('kept');
  });
});