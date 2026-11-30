export type GatePassScreenSlug = 'returnable' | 'non-returnable';
export const gatePassActions = [
  { key: 'create', label: 'Create' },
  { key: 'change', label: 'Change' },
  { key: 'display', label: 'Display' },
  { key: 'report', label: 'Report' },
  { key: 'store-incharge', label: 'Store Incharge' },
  { key: 'plant-scm-head', label: 'Plant SCM Head' },
  { key: 'plant-head', label: 'Plant Head' },
] as const;
export const gatePassBase = (slug: GatePassScreenSlug) => `/gate-pass/${slug}`;
const code = (s: string) => s.toUpperCase().replace(/-/g, '_');

/** Gate Pass child permissions are exact; access to the dashboard must not grant every action or approval stage. */
export function gatePassScreenAccess(path: string, activities: string[]): boolean | null {
  const match = /^\/gate-pass\/(returnable|non-returnable)(?:\/([^/]+))?\/?$/.exec(path);
  if (!match) return null;
  const base = `GATE_PASS_${code(match[1])}`;
  const child = match[2];
  if (!child) return activities.some(a => a === base || gatePassActions.some(x => a === `${base}_${code(x.key)}`));
  return activities.includes(`${base}_${code(child)}`);
}
