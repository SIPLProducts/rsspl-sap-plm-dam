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
