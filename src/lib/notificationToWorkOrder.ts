import type { Notification } from '@/types/sap';

/** Values carried from a Notification into Work Order Create; they only pre-fill visible boxes. */
export type WorkOrderPrefill = { NotificationNumber: string; Description: string; Equipment: string; FunctionalLocation: string; PlanningPlant: string; WorkCenter: string; PlannerGroup: string; OrderType: string; MaintenanceActivityType: string };

type NotificationPrefillSource = Partial<Notification> & {
  OrderType?: unknown;
  MaintenanceActivityType?: unknown;
  MaintAct?: unknown;
  SapResponse?: Record<string, unknown>;
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const valueByKey = (record: Record<string, unknown>, ...keys: string[]): unknown => {
  const entries = Object.entries(record);
  for (const key of keys) {
    const match = entries.find(([candidate]) => candidate.toLowerCase() === key.toLowerCase());
    if (match) return match[1];
  }
  return undefined;
};

const prefillText = (...values: unknown[]): string => {
  for (const value of values) {
    if (value === undefined || value === null || typeof value === 'object') continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return '';
};

/** Read the retained SAP value without adding it to the visible Notification Actions columns. */
const notificationMaintAct = (n: NotificationPrefillSource): string => {
  const response = asRecord(n.SapResponse);
  const nested = asRecord(valueByKey(response, 'notification'));
  return prefillText(
    n.MaintenanceActivityType,
    n.MaintAct,
    valueByKey(response, 'MAINT_ACT', 'MAINTACT', 'MAINACT'),
    valueByKey(nested, 'MAINT_ACT', 'MAINTACT', 'MAINACT'),
  );
};

export const workOrderPrefillFromNotification = (n: NotificationPrefillSource): WorkOrderPrefill => ({
  NotificationNumber: String(n.NotificationNumber || '').trim(),
  Description: String(n.Description || '').trim(),
  Equipment: String(n.Equipment || '').trim(),
  FunctionalLocation: String(n.FunctionalLocation || '').trim(),
  PlanningPlant: String(n.Plant || '').trim(),
  WorkCenter: String(n.WorkCenter || '').trim(),
  PlannerGroup: String(n.PlannerGroup || '').trim(),
  OrderType: String(n.OrderType || '').trim(),
  MaintenanceActivityType: notificationMaintAct(n),
});

/** Overlay only non-blank prefill values so template values are kept where the notification has none. */
export const applyWorkOrderPrefill = <T extends Record<string, unknown>>(form: T, prefill?: Partial<WorkOrderPrefill> | null): T => {
  if (!prefill) return form;
  const next: Record<string, unknown> = { ...form };
  for (const [k, v] of Object.entries(prefill)) if (k in next && String(v ?? '').trim()) next[k] = v;
  return next as T;
};
