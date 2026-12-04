/**
 * Defaults each Operation row's Work Center (ARBPL) to the Main Work Center.
 * Rows the user edited, or rows holding a different (e.g. live SAP) value, are kept.
 * Returns null when nothing changes.
 */
export function applyMainWorkCenterToOperations(
  rows: Record<string, unknown>[],
  previousMain: string,
  nextMain: string,
  userEdited: ReadonlySet<number>,
): Record<string, unknown>[] | null {
  let changed = false;
  const next = rows.map((row, idx) => {
    const key = Object.keys(row).find(k => k.toUpperCase() === 'ARBPL');
    if (!key || userEdited.has(idx)) return row;
    const current = String(row[key] ?? '').trim();
    if (current && current !== previousMain.trim()) return row;
    if (current === nextMain) return row;
    changed = true;
    return { ...row, [key]: nextMain };
  });
  return changed ? next : null;
}

/** Fills each Operation row's Plant (WERKS) with the Equipment plant only where it is still blank. Returns null when nothing changes. */
export function applyEquipmentPlantToOperations(rows: Record<string, unknown>[], plant: string): Record<string, unknown>[] | null {
  const value = plant.trim();
  if (!value) return null;
  let changed = false;
  const next = rows.map(row => {
    const key = Object.keys(row).find(k => k.toUpperCase() === 'WERKS');
    if (!key || String(row[key] ?? '').trim()) return row;
    changed = true;
    return { ...row, [key]: value };
  });
  return changed ? next : null;
}
