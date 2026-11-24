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
