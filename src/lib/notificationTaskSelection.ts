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
const field = (row: unknown, names: string[]) => {
  const r = row && typeof row === 'object' && !Array.isArray(row) ? row as Record<string, unknown> : {};
  for (const name of names) { const hit = Object.entries(r).find(([k]) => k.replace(/_/g, '').toLowerCase() === name)?.[1]; if (hit !== undefined && hit !== null && String(hit).trim()) return String(hit).trim(); }
  return '';
};
/** Saved-task identity: item and task sort numbers together, because different items can share a task number. */
export const notificationTaskKey = (row: unknown): string | undefined => {
  const task = norm(field(row, ['tasksortno']));
  if (!task) return undefined;
  return `${norm(field(row, ['itemsortno', 'qlfdpos']))}/${task}`;
};
/** The item and task sort numbers of a task key ("2/1" → item 2, task 1). */
export const parseNotificationTaskKey = (key: string) => { const [item = '', task = ''] = key.split('/'); return { item, task }; };
