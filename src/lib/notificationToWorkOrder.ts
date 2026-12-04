import type { Notification } from '@/types/sap';

/** Values carried from a Notification into Work Order Create; they only pre-fill visible boxes. */
export type WorkOrderPrefill = { NotificationNumber: string; Description: string; Equipment: string; FunctionalLocation: string; PlanningPlant: string; WorkCenter: string; PlannerGroup: string; OrderType: string };

export const workOrderPrefillFromNotification = (n: Partial<Notification> & { OrderType?: unknown }): WorkOrderPrefill => ({
  NotificationNumber: String(n.NotificationNumber || '').trim(),
  Description: String(n.Description || '').trim(),
  Equipment: String(n.Equipment || '').trim(),
  FunctionalLocation: String(n.FunctionalLocation || '').trim(),
  PlanningPlant: String(n.Plant || '').trim(),
  WorkCenter: String(n.WorkCenter || '').trim(),
  PlannerGroup: String(n.PlannerGroup || '').trim(),
  OrderType: String(n.OrderType || '').trim(),
});

/** Overlay only non-blank prefill values so template values are kept where the notification has none. */
export const applyWorkOrderPrefill = <T extends Record<string, unknown>>(form: T, prefill?: Partial<WorkOrderPrefill> | null): T => {
  if (!prefill) return form;
  const next: Record<string, unknown> = { ...form };
  for (const [k, v] of Object.entries(prefill)) if (k in next && String(v ?? '').trim()) next[k] = v;
  return next as T;
};
