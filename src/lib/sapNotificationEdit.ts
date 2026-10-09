import { extractSapRows, stripSapLeadingZeros } from '@/lib/sapNotificationChange';

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const canonicalize = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(record(value)).map(([key, child]) => [key.toUpperCase(), canonicalize(child)]));
};

/** Edit-only normalization; retain SAP metadata and never use list-generated defaults. */
export function notificationEditRows(payload: unknown, notificationNumber: string): Record<string, unknown>[] {
  const id = stripSapLeadingZeros(notificationNumber);
  if (!id || !/^\d+$/.test(id) || /^0+$/.test(id)) return [];
  const extracted = extractSapRows(payload);
  const rows = extracted.length ? extracted : Object.keys(record(payload)).length ? [record(payload)] : [];
  return rows.map(item => {
    const upper = record(canonicalize(item));
    const normalized = { ...upper, ...record(upper.NOTIFICATION) };
    if (!normalized.QMNUM) normalized.QMNUM = upper.NOTIFICATIONNUMBER;
    // Conflicting envelope/detail IDs must not hydrate another notification.
    if (upper.NOTIFICATIONNUMBER && stripSapLeadingZeros(upper.NOTIFICATIONNUMBER) !== stripSapLeadingZeros(normalized.QMNUM)) return {};
    delete normalized.NOTIFICATION;
    return normalized;
  }).filter(row => stripSapLeadingZeros(row.QMNUM) === id);
}

export function selectedNotificationEditRows(value: unknown, notificationNumber: string): Record<string, unknown>[] {
  const selected = record(value);
  if (stripSapLeadingZeros(selected.NotificationNumber) !== stripSapLeadingZeros(notificationNumber)) return [];
  if (!Object.keys(record(selected.SapResponse)).length) return [];
  return notificationEditRows(Array.isArray(selected.SapEditResponses) ? selected.SapEditResponses : selected.SapResponse, notificationNumber);
}