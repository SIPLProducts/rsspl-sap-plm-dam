import { assertEquals } from 'jsr:@std/assert'
import { buildSapAppMetadata, hasUserManagementPermission, sapAppEmail } from '../_shared/sapUserManagement.ts'

Deno.test('saved User Management permission allows an assigned non-admin role', () => {
  const metadata = buildSapAppMetadata({ user: 'ENGINEER1', roles: ['Engineer'], activities: [] })
  const roles = [{ code: 'Engineer', permissions: { '/user-management': ['view'] } }]
  assertEquals(hasUserManagementPermission(metadata, roles), true)
})

Deno.test('unassigned roles and empty permissions cannot manage roles', () => {
  const roles = [{ code: 'Engineer', permissions: { '/user-management': ['view'] } }]
  assertEquals(hasUserManagementPermission(buildSapAppMetadata({ user: 'OTHER', roles: ['OTHER'], activities: [] }), roles), false)
  assertEquals(hasUserManagementPermission(buildSapAppMetadata({ user: 'ENGINEER1', roles: ['Engineer'], activities: [] }), [{ code: 'Engineer', permissions: {} }]), false)
})

Deno.test('SAP USER_MANAGEMENT activity is accepted without trusting browser storage', () => {
  const metadata = buildSapAppMetadata({ user: 'MANAGER', roles: ['MANAGER'], activities: ['USER_MANAGEMENT'] })
  assertEquals(hasUserManagementPermission(metadata, []), true)
})

Deno.test('application identity is stable and does not contain the SAP user ID', async () => {
  const email = await sapAppEmail('Engineer1')
  assertEquals(email, await sapAppEmail('ENGINEER1'))
  assertEquals(email.includes('engineer1'), false)
  assertEquals(email.endsWith('@plantwise.local'), true)
})
