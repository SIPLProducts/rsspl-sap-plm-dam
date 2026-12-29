/** Header Plant/Role context (display only). Stored per browser session; cleared on logout. */
export interface PlantRole { werks: string; role: string }
export interface HeaderSelection { plants: string[]; role: string }
export const HEADER_CONTEXT_KEY = 'header_plant_role';

/** Roles available for the selected plants, in first-seen order, without duplicates. */
export function rolesForPlants(pairs: PlantRole[], plants: string[]): string[] {
  const out: string[] = [];
  for (const p of pairs) if (plants.includes(p.werks) && !out.includes(p.role)) out.push(p.role);
  return out;
}

/** Keeps only valid plants and drops the role when no selected plant carries it. */
export function pruneSelection(sel: HeaderSelection, pairs: PlantRole[], allPlants: string[]): HeaderSelection {
  const plants = sel.plants.filter(p => allPlants.includes(p));
  const roles = rolesForPlants(pairs, plants);
  return { plants, role: roles.includes(sel.role) ? sel.role : (roles[0] ?? '') };
}

export const readHeaderSelection = (): HeaderSelection | null => {
  try { return JSON.parse(sessionStorage.getItem(HEADER_CONTEXT_KEY) || 'null'); } catch { return null; }
};
export const saveHeaderSelection = (s: HeaderSelection) => sessionStorage.setItem(HEADER_CONTEXT_KEY, JSON.stringify(s));
export const clearHeaderSelection = () => { sessionStorage.removeItem(HEADER_CONTEXT_KEY); sessionStorage.removeItem('header_activities'); };

export const HEADER_ACTIVITIES_KEY = 'header_activities';
export const HEADER_CONTEXT_EVENT = 'header-context-change';
export interface RoleActivities { werks: string; role: string; activities: string[] }

/** Screen codes allowed by the selected role on the selected plants: ['*'] for ADMIN; SAP activities, else saved role screens. */
export function activeActivities(roleActs: RoleActivities[], sel: HeaderSelection, savedScreens: Record<string, string[]>): string[] {
  if (!sel.role) return [];
  if (sel.role.trim().toUpperCase() === 'ADMIN') return ['*'];
  const key = sel.role.trim().toUpperCase();
  // Saved role permissions are authoritative when the role has been configured.
  // SAP activities remain the fallback for roles that have no saved entry.
  if (Object.prototype.hasOwnProperty.call(savedScreens, key)) return [...new Set(savedScreens[key])];
  const out = new Set<string>();
  for (const r of roleActs) if (sel.plants.includes(r.werks) && r.role === sel.role) r.activities.forEach(a => out.add(a));
  return [...out];
}
export const readHeaderActivities = (): string[] | null => {
  try { return JSON.parse(sessionStorage.getItem(HEADER_ACTIVITIES_KEY) || 'null'); } catch { return null; }
};
export const saveHeaderActivities = (a: string[] | null) => {
  const prev = sessionStorage.getItem(HEADER_ACTIVITIES_KEY);
  const next = a ? JSON.stringify(a) : null;
  if (prev === next) return;
  if (next) sessionStorage.setItem(HEADER_ACTIVITIES_KEY, next); else sessionStorage.removeItem(HEADER_ACTIVITIES_KEY);
  window.dispatchEvent(new CustomEvent(HEADER_CONTEXT_EVENT));
};
