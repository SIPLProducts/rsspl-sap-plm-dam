import { assertEquals } from 'jsr:@std/assert'
import { buildSapAppMetadata, sapAppEmail } from '../_shared/sapUserManagement.ts'

Deno.test('SAP login metadata keeps only non-admin role access needed by the app', () => {
  const metadata = buildSapAppMetadata({ user: 'ENGINEER1', roles: ['Engineer'], activities: ['WORK_ORDERS'] })
  assertEquals(metadata, { sapUser: 'ENGINEER1', sapRoles: ['Engineer'], sapActivities: ['WORK_ORDERS'] })
})

Deno.test('SAP login application identity is stable', async () => {
  assertEquals(await sapAppEmail('ENGINEER1'), await sapAppEmail('engineer1'))
})
