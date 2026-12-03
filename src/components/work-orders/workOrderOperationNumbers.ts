/** Sequential SAP operation numbers: 0010, 0020, 0030 ... */
export const operationNumberFor = (index: number) => String((index + 1) * 10).padStart(4, '0');

const blank = (v: unknown) => v === undefined || v === null || String(v).trim() === '';

/** Fill empty ACTIVITY/VORNR on operation rows by position; numbers already present are kept. */
export const numberOperationRows = <T extends Record<string, unknown>>(rows: T[]): T[] =>
  rows.map((row, i) => {
    if (!row || typeof row !== 'object') return row;
    const keys = Object.keys(row).filter(k => ['ACTIVITY', 'VORNR'].includes(k.toUpperCase()));
    if (keys.some(k => !blank(row[k]))) return row;
    const next: Record<string, unknown> = { ...row };
    (keys.length ? keys : ['ACTIVITY']).forEach(k => { next[k] = operationNumberFor(i); });
    return next as T;
  });

/** Apply numbering to the OPERATIONS collection of a request payload. */
export const numberPayloadOperations = (payload: Record<string, unknown>): Record<string, unknown> => {
  const k = Object.keys(payload).find(x => x.toUpperCase() === 'OPERATIONS');
  if (!k || !Array.isArray(payload[k])) return payload;
  return { ...payload, [k]: numberOperationRows(payload[k] as Record<string, unknown>[]) };
};
