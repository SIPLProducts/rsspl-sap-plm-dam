import { mockNotifications } from '@/data/mockData';
import type { Notification } from '@/types/sap';

const STORAGE_KEY = 'demo_notifications';

const sameNotification = (a: string, b: string) => {
  const left = (a || '').replace(/^0+/, '') || a;
  const right = (b || '').replace(/^0+/, '') || b;
  return left === right;
};

export const getStoredNotifications = (): Notification[] => {
  if (typeof window === 'undefined') return mockNotifications;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as Notification[];
    if (!Array.isArray(saved) || saved.length === 0) return mockNotifications;

    const merged = [...mockNotifications];
    saved.forEach((notification) => {
      const idx = merged.findIndex((n) => sameNotification(n.NotificationNumber, notification.NotificationNumber));
      if (idx >= 0) merged[idx] = notification;
      else merged.unshift(notification);
    });
    return merged;
  } catch {
    return mockNotifications;
  }
};

export const findStoredNotification = (notificationNumber: string): Notification | undefined =>
  getStoredNotifications().find((n) => sameNotification(n.NotificationNumber, notificationNumber));

export const upsertStoredNotification = (notification: Notification) => {
  if (typeof window === 'undefined') return;

  const current = getStoredNotifications().filter(
    (n) => !sameNotification(n.NotificationNumber, notification.NotificationNumber),
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify([notification, ...current]));
};