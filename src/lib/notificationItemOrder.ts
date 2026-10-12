/** Non-mutating display ordering; original indices preserve editing and deletion identity. */
export function notificationItemOrder<T extends Record<string, unknown>>(rows: T[], sortKey: string) {
  const normalize = (key: string) => key.replace(/[^a-z0-9]/gi, '').toLowerCase();
  const valueOf = (row: T): string | undefined => {
    const key = Object.keys(row).find(key => normalize(key) === normalize(sortKey));
    const value = String(key ? row[key] ?? '' : '').trim();
    return /^\d+$/.test(value) ? value.replace(/^0+/, '') || '0' : undefined;
  };
  return rows.map((row, originalIndex) => ({ row, originalIndex, value: valueOf(row) }))
    .sort((a, b) => {
      if (a.value === undefined) return b.value === undefined ? a.originalIndex - b.originalIndex : 1;
      if (b.value === undefined) return -1;
      return a.value.length - b.value.length || a.value.localeCompare(b.value) || a.originalIndex - b.originalIndex;
    });
}
