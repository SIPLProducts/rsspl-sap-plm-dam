/**
 * Fills blank sort numbers on rows the user added, so SAP never receives an
 * empty sort number. Existing SAP numbers stay untouched; new numbers continue
 * after the highest existing one and follow the width already used by rows.
 */
export const fillNotificationSortNumbers = <T extends Record<string, unknown>>(rows: T[], sortKey: string): T[] => {
  const keyOf = (row: T) => Object.keys(row).find(key => key.toLowerCase() === sortKey.toLowerCase()) || sortKey;
  const existing = rows.map(row => String(row[keyOf(row)] ?? '').trim()).filter(Boolean);
  const width = existing.find(value => /^0\d+$/.test(value))?.length || 0;
  let next = existing.reduce((max, value) => Math.max(max, Number.parseInt(value, 10) || 0), 0);
  return rows.map(row => {
    const key = keyOf(row);
    if (String(row[key] ?? '').trim()) return row;
    // Fully blank rows keep a blank sort number (accepted by SAP).
    if (Object.values(row).every(value => value === null || value === undefined || (typeof value !== 'object' && String(value).trim() === ''))) return row;
    next += 1;
    return { ...row, [key]: width ? String(next).padStart(width, '0') : String(next) };
  });
};

/** New form Activities need both numbers before legacy payload projection. */
export const prepareNotificationActivities = <T extends Record<string, unknown>>(rows: T[]): T[] =>
  fillNotificationSortNumbers(rows, 'ITEM_SORT_NO').map(row => {
    const itemKey = Object.keys(row).find(key => key.toLowerCase() === 'item_sort_no') || 'ITEM_SORT_NO';
    if (!String(row[itemKey] ?? '').trim()) return row;
    const actKey = Object.keys(row).find(key => key.toLowerCase() === 'act_sort_no') || 'ACT_SORT_NO';
    return String(row[actKey] ?? '').trim() ? row : { ...row, [actKey]: '1' };
  });

/** Only new task rows get defaults; saved item/task identities are never repaired or relinked. */
export const prepareNotificationTasks = <T extends Record<string, unknown>>(rows: T[]): T[] => {
  const keyOf = (row: T, name: string) => Object.keys(row).find(key => key.toLowerCase() === name.toLowerCase()) || name;
  let next = rows.reduce((max, row) => Math.max(max, Number.parseInt(String(row[keyOf(row, 'ITEM_SORT_NO')] ?? ''), 10) || 0), 0);
  return rows.map(row => {
    const taskKey = keyOf(row, 'TASK_SORT_NO');
    if (String(row[taskKey] ?? '').trim()) return row;
    if (Object.values(row).every(value => value == null || (typeof value !== 'object' && String(value).trim() === ''))) return row;
    const itemKey = keyOf(row, 'ITEM_SORT_NO');
    const item = String(row[itemKey] ?? '').trim() || String(++next);
    return { ...row, [itemKey]: item, [taskKey]: '1' };
  });
};
