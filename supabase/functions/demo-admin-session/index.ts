import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'

const DEMO_EMAIL = 'demo-admin@plantwise.local'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const json = (b: unknown, s = 200) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    // One-time random password, rotated on every call; never leaves the server.
    const password = crypto.randomUUID() + crypto.randomUUID()
    let userId: string | undefined
    const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
    const existing = list?.users.find((u) => u.email === DEMO_EMAIL)
    if (existing) {
      userId = existing.id
      const { error } = await admin.auth.admin.updateUserById(userId, { password })
      if (error) throw error
    } else {
      const { data, error } = await admin.auth.admin.createUser({ email: DEMO_EMAIL, password, email_confirm: true })
      if (error) throw error
      userId = data.user.id
    }
    await admin.from('user_roles').upsert({ user_id: userId, role: 'admin' }, { onConflict: 'user_id,role', ignoreDuplicates: true })
    const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false } })
    const { data: signIn, error: sErr } = await anon.auth.signInWithPassword({ email: DEMO_EMAIL, password })
    if (sErr || !signIn.session) throw sErr ?? new Error('No session')
    return json({ access_token: signIn.session.access_token, refresh_token: signIn.session.refresh_token })
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500)
  }
})
