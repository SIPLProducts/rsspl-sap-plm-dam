export const requisitionActions = [
  { key: 'create', label: 'Create' },
  { key: 'change', label: 'Change' },
  { key: 'display', label: 'Display' },
  { key: 'report', label: 'Report' },
  { key: 'hod-actions', label: 'HOD Actions' },
] as const;

export const requisitionBase = (type: 'RGP' | 'NRGP') => `/gate-pass/${type.toLowerCase()}`;

/** Requisition child permissions are exact; access to an overview must not grant every action. */
export function requisitionScreenAccess(path: string, activities: string[]): boolean | null {
  const match = /^\/gate-pass\/(rgp|nrgp)(?:\/([^/]+))?\/?$/.exec(path);
  if (!match) return null;
  const base = `GATE_PASS_${match[1].toUpperCase()}`;
  const child = match[2];
  if (!child) return activities.some(a => a === base || requisitionActions.some(action => a === `${base}_${action.key.toUpperCase().replace(/-/g, '_')}`));
  return activities.includes(`${base}_${child.toUpperCase().replace(/-/g, '_')}`);
}