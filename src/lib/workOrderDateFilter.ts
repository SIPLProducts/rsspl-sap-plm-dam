/** Normalise SAP/ISO/dotted dates to YYYYMMDD; '' when unparsable. */
export function toYmd(value: string | undefined | null): string {
  const v = String(value ?? '').trim();
  let m = v.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  if (m) return m[1] === '0000' ? '' : `${m[1]}${m[2]}${m[3]}`;
  m = v.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
  if (m) return `${m[3]}${m[2]}${m[1]}`;
  return '';
}

/** Inclusive Created Date range check; inactive when both bounds are blank. */
export function matchesCreatedDateRange(created: string | undefined, from: string, to: string): boolean {
  const f = toYmd(from);
  const t = toYmd(to);
  if (!f && !t) return true;
  const d = toYmd(created);
  if (!d) return false;
  return (!f || d >= f) && (!t || d <= t);
}
