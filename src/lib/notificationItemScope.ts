/** Display-only scoping of Causes/Tasks/Activities to a selected Notification item (SAP "For item"). */
type Row = Record<string, unknown>;
export type ScopedSection = 'CAUSE' | 'TASK' | 'ACTIVITY';

const pick = (row: Row, key: string) => {
  const found = Object.keys(row).find(k => k.toUpperCase() === key);
  return String(found ? row[found] ?? '' : '').trim();
};
const norm = (value: string) => (/^\d+$/.test(value) ? value.replace(/^0+/, '') : value);

/** Item number: SAP QLFDPOS/ITEM_SORT_NO, else its displayed position. */
export const itemKeyOf = (item: Row, displayIndex: number) =>
  norm(pick(item, 'QLFDPOS') || pick(item, 'ITEM_SORT_NO')) || String(displayIndex + 1);

/** Parent item number of a cause/task/activity row ('' when header-level). */
export const parentItemOf = (row: Row, section: ScopedSection) => {
  // Older activity rows stored their own serial in ITEM_SORT_NO and the parent in QLFDPOS.
  if (section === 'ACTIVITY' && !pick(row, 'ACT_SORT_NO') && pick(row, 'QLFDPOS')) return norm(pick(row, 'QLFDPOS'));
  const value = norm(pick(row, 'ITEM_SORT_NO') || pick(row, 'QLFDPOS'));
  return value === '' || value === '0' ? '' : value;
};

export const filterRowsForItem = <T extends Row>(entries: { row: T; originalIndex: number }[], itemKey: string | null, section: ScopedSection) =>
  itemKey === null ? entries : entries.filter(({ row }) => parentItemOf(row, section) === itemKey);

/** Link field to set on a new row added while an item is selected. */
export const linkFieldFor = (row: Row) => Object.keys(row).find(k => k.toUpperCase() === 'ITEM_SORT_NO') || 'ITEM_SORT_NO';
