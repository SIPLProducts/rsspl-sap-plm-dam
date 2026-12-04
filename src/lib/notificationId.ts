/** Notification numbers match regardless of SAP leading-zero padding (e.g. 120000000050 vs 000120000000050). */
export const sameNotificationId = (a: unknown, b: unknown): boolean => {
  const norm = (v: unknown) => { const t = String(v ?? '').trim(); return /^\d+$/.test(t) ? t.replace(/^0+/, '') || '0' : t.toUpperCase(); };
  const x = norm(a); return x !== '' && x === norm(b);
};
