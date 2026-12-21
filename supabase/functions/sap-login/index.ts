// Performs the SAP Login API call server-side, so signed-out visitors never see SAP credentials or proxy secrets.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'

const Body = z.object({ user: z.string().trim().min(1).max(40), password: z.string().min(1).max(100) })
const RENDER_PROXY_URL = 'https://mb21sapapis.onrender.com/proxy'
const pick = (own?: string | null, global?: string | null) => (own && own.trim() ? own : global || '')
const isLoginAddress = (r: any) => r.status === 'Active' && String(r.method).toUpperCase() === 'POST' && /\/(?:dam|pr)\/login\/login\/?(?:\?|$)/i.test(String(r.endpoint_path || '').trim())
const hasLoginKey = (r: any) => /"LOGIN"\s*:/i.test(String(r.body_template || ''))

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  const parsed = Body.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return json({ error: 'Enter your User ID and password.' }, 400)
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    const [{ data: cfgs }, { data: systems }, { data: mws }] = await Promise.all([
      db.from('sap_api_configs').select('*'),
      db.from('sap_systems').select('*').order('created_at', { ascending: true }),
      db.from('sap_middleware_settings').select('*').order('created_at', { ascending: true }).limit(1),
    ])
    const list = [...(cfgs ?? [])].sort((a: any, b: any) => Number(/\/dam\/login\/login/i.test(b.endpoint_path || '')) - Number(/\/dam\/login\/login/i.test(a.endpoint_path || '')))
    const cfg = list.find((r: any) => isLoginAddress(r) && hasLoginKey(r))
      ?? list.find((r: any) => isLoginAddress(r) && /login/i.test(r.name || '') && !/create|edit|delete|user/i.test(r.name || ''))
    if (!cfg) return json({ error: 'No active Login API (POST /dam/login/login or /pr/login/login) is set up in API Settings.' }, 404)
    const sys = (systems ?? []).find((s: any) => s.is_active) ?? ((systems ?? []).length === 1 ? systems![0] : undefined)
    const mw: any = (mws ?? [])[0] ?? {}
    const baseUrl = pick(/^https?:\/\/sap-server:8000\/?$/i.test(cfg.base_url || '') ? '' : cfg.base_url, sys?.base_url)
    const username = pick(cfg.username, sys?.username), password = pick(cfg.password, sys?.password)
    // This function runs in its own container, where 127.0.0.1 is not the host: SAP_MIDDLEWARE_URL overrides it.
    const proxyBase = Deno.env.get('SAP_MIDDLEWARE_URL') || pick(cfg.connection_mode_url, mw.middleware_url)
    const secret = pick(cfg.connection_mode_password, mw.proxy_secret)
    const timeout = parseInt(pick(cfg.timeout, mw.timeout)) || 30000
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' }
    if (cfg.auth_type === 'Basic Auth' && username && password) headers.Authorization = `Basic ${btoa(`${username}:${password}`)}`
    const proxyUrl = proxyBase ? `${proxyBase.replace(/\/$/, '')}/proxy` : RENDER_PROXY_URL
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-proxy-secret': secret },
      body: JSON.stringify({ url: `${baseUrl.replace(/\/$/, '')}${cfg.endpoint_path}`, method: 'POST', headers, timeout,
        body: { LOGIN: { USER: parsed.data.user.toUpperCase(), PASSWORD: parsed.data.password } } }),
      signal: AbortSignal.timeout(timeout * 2 + 5000),
    })
    const text = await res.text()
    let status = res.status, body = text
    try { const j = JSON.parse(text); if (j && typeof j.status === 'number' && 'body' in j) { status = j.status; body = typeof j.body === 'string' ? j.body : JSON.stringify(j.body) } } catch { /* raw */ }
    return json({ status, body })
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Could not reach SAP.' }, 502)
  }
})
