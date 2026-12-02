export type OrderConfirmationStatus = { label: string; tone: 'success' | 'warning' } | null;

/** Reads SAP SYSTEM_STATUS words; CNF = Confirmed, PCNF = Partially Confirmed. */
export function orderConfirmationStatus(systemStatus: unknown): OrderConfirmationStatus {
  const words = String(systemStatus ?? '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  if (words.includes('CNF')) return { label: 'Confirmed', tone: 'success' };
  if (words.includes('PCNF')) return { label: 'Partially Confirmed', tone: 'warning' };
  return null;
}
