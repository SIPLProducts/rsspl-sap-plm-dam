import { describe, expect, it } from 'vitest';
import {
  buildNotificationDisplayFields,
  formatNotificationDisplayValue,
  normalizeNotificationRows,
  notificationValueAtPath,
} from '@/lib/sapNotifications';

describe('normalizeNotificationRows', () => {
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

  it('builds configured columns first and appends every unconfigured response field', () => {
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

    expect(fields.slice(0, 3).map(field => field.uiFieldName)).toEqual(['Notification No', 'Short Text', 'Items']);
    expect(fields.map(field => field.sapParameter)).toEqual(expect.arrayContaining([
      'notificationStatus', 'responseMessage', 'notification.customField',
    ]));
    expect(notificationValueAtPath(rows[0].SapResponse || {}, 'notification.CUSTOMFIELD')).toBe('Dynamic');
    expect(formatNotificationDisplayValue(notificationValueAtPath(rows[0].SapResponse || {}, 'notification.items[]')))
      .toBe('[{"fetxt":"Seal"}]');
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