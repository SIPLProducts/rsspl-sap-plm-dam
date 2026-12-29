import { z } from 'npm:zod@3'

export const SapAppMetadata = z.object({
  sapUser: z.string().min(1),
  sapRoles: z.array(z.string()).default([]),
  sapActivities: z.array(z.string()).default([]),
})
export type SapAppMetadata = z.infer<typeof SapAppMetadata>

export const buildSapAppMetadata = (session: { user: string; roles: string[]; activities: string[] }): SapAppMetadata => ({
  sapUser: session.user,
  sapRoles: session.roles,
  sapActivities: session.activities,
})

/** A stable, non-reversible identity for the application account created after SAP authentication. */
export async function sapAppEmail(user: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.trim().toUpperCase()))
  const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
  return `sap-${hex.slice(0, 40)}@plantwise.local`
}

export interface SavedRoleAccessRow {
  code?: string | null
  name?: string | null
  permissions?: Record<string, string[]> | null
}

const hasUserManagementActivity = (activities: string[]) =>
  activities.some(a => a.trim().toUpperCase() === 'USER_MANAGEMENT')

const roleHasUserManagement = (role: SavedRoleAccessRow) =>
  Object.entries(role.permissions ?? {}).some(([screen, actions]) =>
    screen.trim().toLowerCase() === '/user-management' && Array.isArray(actions) && actions.length > 0)

/** Server-side authorization for User Management writes; app_metadata is set only after SAP authentication. */
export function hasUserManagementPermission(metadata: SapAppMetadata, savedRoles: SavedRoleAccessRow[]): boolean {
  const assigned = new Set(metadata.sapRoles.map(r => r.trim().toUpperCase()))
  if (assigned.has('ADMIN') || hasUserManagementActivity(metadata.sapActivities)) return true
  return savedRoles.some(role => assigned.has(String(role.code ?? role.name ?? '').trim().toUpperCase()) && roleHasUserManagement(role))
}
