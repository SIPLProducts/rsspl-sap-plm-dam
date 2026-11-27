/** Writes each component row's screen Operation Number into SAP's OPER_NO (row order = screen order). */
export function applyWorkOrderComponentOperNos(payload: Record<string, unknown>, operNos: string[]): Record<string, unknown> {
  const key = Object.keys(payload).find(k => k.toUpperCase() === 'COMPONENTS');
  const rows = key ? payload[key] : undefined;
  if (!Array.isArray(rows)) return payload;
  rows.forEach((row, i) => {
    if (!row || typeof row !== 'object' || !operNos[i]) return;
    const r = row as Record<string, unknown>;
    const existing = Object.keys(r).find(k => k.toUpperCase() === 'OPER_NO') || 'OPER_NO';
    r[existing] = operNos[i];
  });
  return payload;
}

export const missingComponentOperNo = (operNos: string[]) => operNos.findIndex(v => !String(v ?? '').trim());
