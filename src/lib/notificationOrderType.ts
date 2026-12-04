/** Order Number shown on Notification Change/Display: SAP Notification Fetch `orderid` (any casing). Display only. */
export const notificationOrderTypeValue = (row: Record<string, unknown> | null | undefined): string => {
  if (!row) return '';
  const key = Object.keys(row).find(k => k.toLowerCase() === 'orderid');
  const value = key ? row[key] : '';
  return value === null || value === undefined ? '' : String(value).trim();
};
