import type { Notification } from '@/types/sap';

/** Values carried from a Notification into Work Order Create; they only pre-fill visible boxes. */
export type WorkOrderPrefill = { NotificationNumber: string; Description: string; Equipment: string; FunctionalLocation: string; PlanningPlant: string; WorkCenter: string; PlannerGroup: string; OrderType: string; MaintenanceActivityType: string; Malfunction?: Record<string, string> };

/** Source aliases are also used to hide only the requested response columns. */
const malfunctionSources = [
  { target: 'MSAUS', keys: ['BREAKDOWN', 'MSAUS', 'BreakdownIndicator'] },
  { target: 'AUSVN', keys: ['STRMLFNDATE', 'STRMLFDATE', 'AUSVN', 'MalfunctionStartDate', 'StartOfMalfunctionDate'] },
  { target: 'AUSBS', keys: ['ENDMLFNDATE', 'ENDMLFENDATE', 'AUSBS', 'MalfunctionEndDate', 'EndOfMalfunctionDate'] },
  { target: 'AUZTV', keys: ['STRMLFNTIME', 'STRMLFTIME', 'AUZTV', 'MalfunctionStartTime', 'StartOfMalfunctionTime'] },
  { target: 'AUZTB', keys: ['ENDMLFNTIME', 'AUZTB', 'MalfunctionEndTime', 'EndOfMalfunctionTime'] },
  { target: 'AUSZT', keys: ['DOWNTIME', 'AUSZT', 'BreakdownDuration'] },
  { target: 'MAUEH', keys: ['UNIT', 'MAUEH', 'DOWNTIME_UNIT', 'BreakdownDurationUnit'] },
] as const;
const normalizedKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
export const isNotificationConversionField = (path: string, label = '') => {
  const leaf = path.replace(/\[\]$/g, '').split('.').pop() || path;
  return malfunctionSources.some(({ keys }) => keys.some(key => normalizedKey(key) === normalizedKey(leaf) || normalizedKey(key) === normalizedKey(label)));
};

/** Populate only existing configured keys; screen-only Unit must not extend writes. */
export const applyNotificationMalfunctionPrefill = (payload: Record<string, unknown>, values?: Record<string, string>) => {
  const next = { ...payload };
  for (const key of Object.keys(next)) {
    const source = malfunctionSources.find(({ keys }) => keys.some(alias => normalizedKey(alias) === normalizedKey(key)));
    if (source && values && source.target in values) next[key] = values[source.target];
  }
  return next;
};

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

const notificationMalfunction = (n: NotificationPrefillSource): Record<string, string> => {
  const response = asRecord(n.SapResponse);
  const nested = asRecord(valueByKey(response, 'notification'));
  const values: Record<string, string> = {};
  for (const { target, keys } of malfunctionSources) {
    // Raw SAP fields win over normalized fields, whose defaults can hide missing data.
    const records = n.SapResponse ? [nested, response] : [asRecord(n)];
    const raw = records.map(record => valueByKey(record, ...keys)).find(value => value !== undefined);
    if (raw === undefined || (raw !== null && typeof raw === 'object')) continue;
    let text = String(raw ?? '').trim();
    if (target === 'MSAUS') text = /^(x|true|1)$/i.test(text) ? 'X' : '';
    if (target === 'AUSVN' || target === 'AUSBS') text = /^0000-?00-?00$/.test(text) ? '' : text.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    if (target === 'AUZTV' || target === 'AUZTB') text = text.replace(/^(\d{2})(\d{2})(\d{2})$/, '$1:$2:$3');
    values[target] = text;
  }
  return values;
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
  Malfunction: notificationMalfunction(n),
});

/** Overlay only non-blank prefill values so template values are kept where the notification has none. */
export const applyWorkOrderPrefill = <T extends Record<string, unknown>>(form: T, prefill?: Partial<WorkOrderPrefill> | null): T => {
  if (!prefill) return form;
  const next: Record<string, unknown> = { ...form };
  for (const [k, v] of Object.entries(prefill)) if (k in next && String(v ?? '').trim()) next[k] = v;
  return next as T;
};
