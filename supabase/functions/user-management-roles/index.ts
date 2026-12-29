import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { SapAppMetadata, hasUserManagementPermission } from '../_shared/sapUserManagement.ts'

const PermissionAction = z.enum(['view', 'create', 'edit', 'delete', 'execute', 'approve', 'export'])
const Role = z.object({
  id: z.string().optional(),
  code: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(160),
  description: z.string().max(1000).default(''),
  permissions: z.record(z.array(PermissionAction)).default({}),
})
const RequestBody = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list') }),
  z.object({ action: z.literal('upsert'), role: Role }),
  z.object({ action: z.literal('delete'), code: z.string().trim().min(1).max(120) }),
])

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)
  try {
    const parsed = RequestBody.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: 'Invalid role management request.' }, 400)
    const url = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !anonKey || !serviceKey) return json({ error: 'Role management is not configured.' }, 503)
    const authorization = req.headers.get('Authorization') ?? ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
    if (!token) return json({ error: 'Sign in again to manage roles.' }, 401)
    const anon = createClient(url, anonKey, { auth: { persistSession: false } })
    const { data: authData, error: authError } = await anon.auth.getUser(token)
    if (authError || !authData.user) return json({ error: 'Your session has expired. Sign in again.' }, 401)
    const metadata = SapAppMetadata.safeParse(authData.user.app_metadata)
    if (!metadata.success) return json({ error: 'This account does not have SAP role management access.' }, 403)
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
    const { data: savedRoles, error: readError } = await admin.from('um_roles').select('id, code, name, description, permissions').order('created_at')
    if (readError) return json({ error: 'Roles could not be loaded.' }, 500)
    if (parsed.data.action === 'list') return json({ roles: savedRoles ?? [] })
    if (!hasUserManagementPermission(metadata.data, savedRoles ?? [])) {
      return json({ error: 'Your assigned roles do not allow User Management changes.' }, 403)
    }
    if (parsed.data.action === 'delete') {
      const { error } = await admin.from('um_roles').delete().eq('code', parsed.data.code)
      if (error) return json({ error: 'The role could not be deleted.' }, 500)
      return json({ ok: true })
    }
    const role = parsed.data.role
    const { data, error } = await admin.from('um_roles').upsert({
      code: role.code,
      name: role.name,
      description: role.description,
      permissions: role.permissions,
    }, { onConflict: 'code' }).select('id, code, name, description, permissions').single()
    if (error || !data) return json({ error: 'The role could not be saved.' }, 500)
    return json({ role: data })
  } catch {
    return json({ error: 'Role management is unavailable.' }, 500)
  }
})
