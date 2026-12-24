import { describe, expect, it } from 'vitest';
import { newestNotificationsFirst, notificationActionTypeOptions, notificationTypeFilterLabel } from '@/lib/notificationListPresentation';
import { NOTIFICATION_TYPE_OPTIONS } from '@/lib/notificationTypes';

describe('Notification Actions list presentation', () => {
  it('orders All Types numerically without changing input or dropping unknown codes', () => {
    const codes = ['R6', 'R2', 'R1', 'R10', 'R3', '', 'R2'];
    expect(notificationActionTypeOptions(codes)).toEqual(['R1', 'R2', 'R3', 'R6', 'R10']);
    expect(codes).toEqual(['R6', 'R2', 'R1', 'R10', 'R3', '', 'R2']);
  });
  it('puts the latest notification first across types without mutating SAP rows', () => {
    const rows = [
      { NotificationNumber: '160000000003', ReportedDate: '2026-12-21', NotificationType: 'R6' },
      { NotificationNumber: '160000000002', ReportedDate: '2026-11-10', NotificationType: 'R6' },
      { NotificationNumber: '150000000001', ReportedDate: '2026-12-23', NotificationType: 'R5' },
    ];
    expect(newestNotificationsFirst(rows).map(row => row.NotificationNumber)).toEqual(['150000000001', '160000000003', '160000000002']);
    expect(rows.map(row => row.NotificationNumber)).toEqual(['160000000003', '160000000002', '150000000001']);
  });
  it('uses descending numeric notification numbers for equal dates and puts undated rows last', () => {
    const rows = [
      { NotificationNumber: '9', ReportedDate: '2026-12-24' },
      { NotificationNumber: '100', ReportedDate: '' },
      { NotificationNumber: '10', ReportedDate: '2026-12-24' },
    ];
    expect(newestNotificationsFirst(rows).map(row => row.NotificationNumber)).toEqual(['10', '9', '100']);
  });
  it('reuses Create Notification descriptions while retaining unknown SAP type codes', () => {
    for (const option of NOTIFICATION_TYPE_OPTIONS) {
      expect(notificationTypeFilterLabel(option.value)).toBe(`${option.value} - ${option.text}`);
    }
    expect(notificationTypeFilterLabel('Z9')).toBe('Z9');
  });
});