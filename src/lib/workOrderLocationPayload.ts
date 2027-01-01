export type WorkOrderLocationValues = { ABCINDIC: string; SORTFIELD: string };
const aliases = { ABCINDIC: ['ABCINDIC', 'ABCIND', 'ABCKZ'], SORTFIELD: ['SORTFIELD', 'EQFNR'] };
const read = (source: Record<string, unknown>, names: string[]) => {
  for (const name of names) {
    const key = Object.keys(source).find(key => key.toUpperCase() === name);
    if (key !== undefined) return source[key] == null || typeof source[key] === 'object' ? '' : String(source[key]);
  }
  return undefined;
};

/** Only these two authorized Location fields may add missing write keys. */
export function applyWorkOrderLocation(target: Record<string, unknown>, values?: WorkOrderLocationValues, edits: Record<string, unknown> = {}, live: Record<string, unknown> = {}) {
  for (const [key, names] of Object.entries(aliases)) {
    const value = values?.[key as keyof WorkOrderLocationValues] ?? read(edits, names) ?? read(live, names);
    if (value !== undefined) {
      const existing = Object.keys(target).find(candidate => candidate.toUpperCase() === key);
      target[existing ?? key] = value;
    }
  }
}

export function verifyWorkOrderLocation(edits: Record<string, unknown>, sent: Record<string, unknown>, live: Record<string, unknown>) {
  return Object.entries(aliases).filter(([, names]) => read(edits, names) !== undefined)
    .filter(([key, names]) => (read(sent, [key]) ?? '').trim() !== (read(live, key === 'ABCINDIC' ? ['ABCIND', ...names] : names) ?? '').trim())
    .map(([key]) => key);
}