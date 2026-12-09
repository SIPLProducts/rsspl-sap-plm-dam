/** Writes each component row's screen Operation Number into SAP's OPER_NO (row order = screen order). */
export function applyWorkOrderComponentOperNos(payload: Record<string, unknown>, operNos: string[]): Record<string, unknown> {
  const key = Object.keys(payload).find(k => k.toUpperCase() === 'COMPONENTS');
  const rows = key ? payload[key] : undefined;
  if (!Array.isArray(rows)) return payload;
  rows.forEach((row, i) => {
    if (!row || typeof row !== 'object' || !operNos[i]) return;
    const r = row as Record<string, unknown>;
    // Use the key the configured row already has: OPER_NO (older shape) or ACTIVITY/VORNR (newer Change shape).
    const keys = Object.keys(r);
    const existing = keys.find(k => k.toUpperCase() === 'OPER_NO') || keys.find(k => k.toUpperCase() === 'ACTIVITY') || keys.find(k => k.toUpperCase() === 'VORNR') || 'OPER_NO';
    const v = String(operNos[i]).trim();
    r[existing] = /^\d+$/.test(v) ? v.padStart(4, '0') : v;
  });
  return payload;
}

export const missingComponentOperNo = (operNos: string[]) => operNos.findIndex(v => !String(v ?? '').trim());

const norm = (v: unknown) => { const t = String(v ?? '').trim(); return /^\d+$/.test(t) ? t.padStart(4, '0') : t; };
/** Index of the first component whose Operation No. is not one of the screen's operations, else -1. */
export const unknownComponentOperNo = (operNos: string[], operationNos: unknown[]) => {
  const known = new Set(operationNos.map(norm).filter(Boolean));
  if (!known.size) return -1;
  return operNos.findIndex(v => norm(v) !== '' && !known.has(norm(v)));
};
