const norm = (v: unknown) => String(v ?? '').trim().replace(/^0+/, '');
/** A task number is selectable when it appears at least once (duplicates allowed). */
export const notificationTaskExists = (ids: unknown[], id: unknown) => { const n = norm(id); return Boolean(n) && ids.some(x => norm(x) === n); };
/** Same task number is sent once even if several rows share it. */
export const uniqueNotificationTaskIds = (ids: string[]) => { const seen = new Set<string>(); return ids.filter(id => { const n = norm(id); if (!n || seen.has(n)) return false; seen.add(n); return true; }); };
/** Unique task numbers of the ticked rows. */
export const selectedTaskIdsForRows = (ids: unknown[], rows: number[]) => uniqueNotificationTaskIds(rows.map(i => String(ids[i] ?? '')).filter(Boolean));
/** Keep ticked rows whose task number is still in `keepIds`. */
export const keepTaskRowsForIds = (ids: unknown[], rows: number[], keepIds: string[]) => {
  const keep = new Set(keepIds.map(norm));
  const next = rows.filter(i => keep.has(norm(ids[i])) && norm(ids[i]) !== '');
  return next.length === rows.length ? rows : next;
};
/** Tick or untick one row only. */
export const toggleTaskRow = (rows: number[], row: number, checked: boolean) => checked ? (rows.includes(row) ? rows : [...rows, row]) : rows.filter(r => r !== row);
