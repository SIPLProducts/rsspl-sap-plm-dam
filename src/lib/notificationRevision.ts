const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Revision comes from the box actually shown: the configured box when present, otherwise the local box. */
export function resolveCreateRevision(
  shownFields: { key: string; label?: string }[],
  values: Record<string, unknown>,
  localRevision: string,
): unknown {
  const shown = shownFields.find(f => [f.key, f.label].some(v => norm(v) === 'revision'));
  if (!shown) return localRevision;
  const k = Object.keys(values).find(key => key.toLowerCase() === String(shown.key).toLowerCase());
  return k ? values[k] : '';
}
