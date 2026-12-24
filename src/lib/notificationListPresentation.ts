import type { SapNotification } from '@/lib/sapNotifications';
import { NOTIFICATION_TYPE_OPTIONS } from '@/lib/notificationTypes';

/** Sort a copy across all types before pagination; missing dates come last. */
export const newestNotificationsFirst = <T extends Pick<SapNotification, 'ReportedDate' | 'NotificationNumber'>>(rows: readonly T[]): T[] =>
  [...rows].sort((a, b) => {
    const dateOrder = (b.ReportedDate || '').localeCompare(a.ReportedDate || '');
    return dateOrder || b.NotificationNumber.localeCompare(a.NotificationNumber, undefined, { numeric: true });
  });

export const notificationTypeFilterLabel = (code: string): string => {
  const option = NOTIFICATION_TYPE_OPTIONS.find(option => option.value === code);
  return option ? `${code} - ${option.text}` : code;
};

/** Sort filter codes only; preserve newest-first table rows. */
export const notificationActionTypeOptions = (codes: readonly string[]): string[] =>
  [...new Set(codes.filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
