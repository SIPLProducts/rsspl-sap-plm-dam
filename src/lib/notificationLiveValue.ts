/** Case-insensitive read of the first non-blank SAP key, in priority order. */
export const liveSapValue = (row: Record<string, unknown>, ...keys: string[]): string => {
  const lower = new Map(Object.entries(row).map(([k, v]) => [k.toLowerCase(), v]));
  for (const key of keys) {
    const v = String(lower.get(key.toLowerCase()) ?? '').trim();
    if (v) return v;
  }
  return '';
};
