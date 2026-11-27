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
export const clearHeaderSelection = () => sessionStorage.removeItem(HEADER_CONTEXT_KEY);
