/** Work = Number of Capacities × Duration, rounded to 3 decimals; null when either value is blank/non-numeric. */
export function calculateOperationWork(capacities: unknown, duration: unknown): number | null {
  const num = (v: unknown) => {
    const s = String(v ?? '').trim().replace(',', '.');
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  };
  const c = num(capacities), d = num(duration);
  if (c === null || d === null) return null;
  return Math.round(c * d * 1000) / 1000;
}
