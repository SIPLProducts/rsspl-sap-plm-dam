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

/** Keys present in live SAP rows that no fixed column shows (union in reply order); *_ACT change flags excluded. */
export const extraLiveColumnKeys = (rows: Record<string, unknown>[], knownAliases: string[]): string[] => {
  const known = new Set(knownAliases.map(a => a.toUpperCase()));
  const out: string[] = [];
  for (const row of rows) for (const key of Object.keys(row || {})) {
    const up = key.toUpperCase();
    if (known.has(up) || /_ACT$/.test(up) || out.some(k => k.toUpperCase() === up)) continue;
    const v = row[key];
    if (v !== null && typeof v === 'object') continue;
    out.push(key);
  }
  return out;
};

/** Row templates for OPERATIONS/COMPONENTS in a configured body (top level or one wrapper deep). */
export const templateRows = (body: unknown, key: 'OPERATIONS' | 'COMPONENTS'): Record<string, unknown>[] => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return [];
  const direct = liveRows(body as Record<string, unknown>, key);
  if (direct.length) return direct;
  for (const v of Object.values(body as Record<string, unknown>)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) { const r = liveRows(v as Record<string, unknown>, key); if (r.length) return r; }
  }
  return [];
};

/** Create-screen extra columns: keys from the Change config row templates, minus fixed and hidden columns. */
export const createExtraColumnKeys = (body: unknown, key: 'OPERATIONS' | 'COMPONENTS', knownAliases: string[], hidden: string[]): string[] =>
  extraLiveColumnKeys(templateRows(body, key), [...knownAliases, ...hidden]);
