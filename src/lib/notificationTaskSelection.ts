const norm = (v: unknown) => String(v ?? '').trim().replace(/^0+/, '');
/** A task number is selectable when it appears at least once (duplicates allowed). */
export const notificationTaskExists = (ids: unknown[], id: unknown) => { const n = norm(id); return Boolean(n) && ids.some(x => norm(x) === n); };
/** Same task number is sent once even if several rows share it. */
export const uniqueNotificationTaskIds = (ids: string[]) => { const seen = new Set<string>(); return ids.filter(id => { const n = norm(id); if (!n || seen.has(n)) return false; seen.add(n); return true; }); };
