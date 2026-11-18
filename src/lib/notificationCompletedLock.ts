/** A notification is Completed when SAP's status carries NOCO or the word "completed". */
export function isNotificationCompleted(status: unknown): boolean {
  const text = String(status ?? '');
  return /(^|[^a-z0-9])noco([^a-z0-9]|$)/i.test(text) || /completed/i.test(text);
}
