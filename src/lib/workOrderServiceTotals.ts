const num = (v: unknown): number | null => {
  const s = String(v ?? '').trim().replace(/,/g, '');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const fmt = (n: number) => String(Math.round(n * 100) / 100);

/** Net Value = Quantity × Gross Price; blank when either is blank/invalid. */
export function lineNetValue(qty: unknown, gross: unknown): string {
  const q = num(qty), g = num(gross);
  return q === null || g === null ? '' : fmt(q * g);
}

/** Total Net Value = sum of each line's Net Value (invalid lines count as 0). */
export function servicesTotal(rows: Array<Record<string, unknown>>): string {
  return fmt(rows.reduce((s, r) => s + (num(lineNetValue(r.MENGE, r.BRTWR)) ?? 0), 0));
}

export function withNetValue<T extends Record<string, unknown>>(row: T): T {
  return { ...row, NETWR: lineNetValue(row.MENGE, row.BRTWR) };
}
