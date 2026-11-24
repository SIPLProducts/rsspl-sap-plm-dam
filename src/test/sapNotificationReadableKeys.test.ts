import { describe, it, expect } from 'vitest';
import { normalizeNotificationRows, notificationValueAtPath, buildNotificationDisplayFields } from '@/lib/sapNotifications';

const reply = JSON.stringify([{ priority: '', createdBy: 'SARVIINFO2', dateOfNotification: '20261118', notificationNumber: '160000001261', notificationStatus: 'OSNO', notificationType: 'R6', shortText: 'I D FAN MP', functionalLocation: '3750-BOILR1-GRATE1', equipmentNumber: '100000069         ', maintenancePlant: '3750' }]);

describe('Get Notifications readable keys', () => {
  const [n] = normalizeNotificationRows(reply);
  it('fills notification records', () => {
    expect(n.NotificationType).toBe('R6');
    expect(n.Description).toBe('I D FAN MP');
    expect(n.FunctionalLocation).toBe('3750-BOILR1-GRATE1');
    expect(n.Equipment).toBe('100000069');
    expect(n.Plant).toBe('3750');
    expect(n.ReportedDate).toBe('2026-11-18');
  });
  it('fills configured SAP-style columns', () => {
    expect(notificationValueAtPath(n.SapResponse!, 'notification.qmart')).toBe('R6');
    expect(notificationValueAtPath(n.SapResponse!, 'notification.equnr')).toBe('100000069');
    expect(notificationValueAtPath(n.SapResponse!, 'notification.ingrp')).toBeUndefined();
  });
  it('adds no duplicate columns', () => {
    const fields = buildNotificationDisplayFields([n], [{ uiFieldName: 'Notification Type', sapParameter: 'notification.qmart' } as never]);
    expect(fields.filter(f => /qmart|notificationType/i.test(String(f.sapParameter)))).toHaveLength(1);
  });
});

describe('Notification table columns follow the SAP reply', () => {
  const rows = normalizeNotificationRows(JSON.stringify([{ priority: '', createdBy: 'SARVIINFO4', dateOfNotification: '20261120', notificationNumber: '160000001274', notificationStatus: 'OSNO', notificationType: 'R6', shortText: '', functionalLocation: '3750-FGCSY1-IDFAN1', equipmentNumber: '100000066         ', maintenancePlant: '3750' }]));
  const configured = [
    { uiFieldName: 'Notification Type', sapParameter: 'notification.qmart' },
    { uiFieldName: 'Planner Group', sapParameter: 'notification.ingrp' },
    { uiFieldName: 'Work Center', sapParameter: 'notification.gewrk' },
  ] as never[];
  const fields = buildNotificationDisplayFields(rows, configured);
  it('shows exactly the 10 returned fields', () => expect(fields).toHaveLength(10));
  it('drops configured fields SAP did not return', () => {
    expect(fields.some(f => f.uiFieldName === 'Planner Group' || f.uiFieldName === 'Work Center')).toBe(false);
  });
  it('keeps empty shortText column and configured label', () => {
    expect(fields.some(f => f.sapParameter === 'shortText')).toBe(true);
    expect(fields.find(f => f.sapParameter === 'notificationType')?.uiFieldName).toBe('Notification Type');
  });
});
