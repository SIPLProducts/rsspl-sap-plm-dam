/** Display value for a table cell from the live SAP reply row, by column aliases (case-insensitive). Blank when absent. */
export const liveRowCellValue = (row: Record<string, unknown> | undefined, aliases: string[]): string => {
  if (!row) return '';
  for (const alias of aliases) {
    const key = Object.keys(row).find(k => k.toUpperCase() === alias.toUpperCase());
    if (!key) continue;
    const v = row[key];
    if (v === undefined || v === null || typeof v === 'object') continue;
    const s = String(v);
    if (s === '' || /^0000-?00-?00$/.test(s)) continue;
    return s;
  }
  return '';
};

export const liveRows = (details: Record<string, unknown>, key: 'OPERATIONS' | 'COMPONENTS'): Record<string, unknown>[] => {
  const found = Object.keys(details || {}).find(k => k.toUpperCase() === key);
  const v = found ? details[found] : undefined;
  return Array.isArray(v) ? v as Record<string, unknown>[] : [];
};
