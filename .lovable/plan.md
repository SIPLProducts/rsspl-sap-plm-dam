# Corrected Ubuntu Deployment Guide (DEPLOYMENT_UBUNTU.md)

Create one new file at the project root: `DEPLOYMENT_UBUNTU.md`. No application code changes.

Since you asked for self-hosted Supabase, the guide documents that as the primary path and keeps the Lovable Cloud path as a shorter appendix, with an explicit note on which steps drop away if you choose it.

## What the repository verifiably requires

- Static SPA: `package.json` has only `vite build` → `dist/`. No server process. No `Dockerfile`, `docker-compose.yml`, nginx config, PM2 file, systemd unit, or CI workflow exists — "Not found in project"; the guide supplies templates.
- SPA fallback: `src/App.tsx` uses `BrowserRouter`, so nginx needs `try_files ... /index.html`.
- PWA: `vite-plugin-pwa` in `vite.config.ts` → HTTPS required, no-cache headers for `index.html` and `sw.js`, long cache for hashed assets.
- Build-time env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (`src/integrations/supabase/client.ts`), `VITE_SUPABASE_PROJECT_ID`. Baked into the bundle — must be correct before `npm run build`.
- Backend surface is only two things: table `sap_api_configs` (`src/lib/sapConfig.ts`, created by `supabase/migrations/20260424…sql`; second migration is a data update) and the edge function `supabase/functions/sharvi-ai/index.ts` called at `${VITE_SUPABASE_URL}/functions/v1/sharvi-ai` from `src/pages/SharviAI.tsx`, which needs an AI gateway key.
- SAP traffic never touches Supabase: browser → `https://mb21sapapis.onrender.com/proxy` (`src/lib/sapConfig.ts`). Outbound HTTPS from client browsers to that host must be allowed.

## Guide structure

1. **Requirement verdict table** — per component: required / not required / conditional, with the file that proves it. Explicitly marks PostgreSQL host package, Redis, PM2 and systemd units as not required.
2. **Path A — self-hosted Supabase** (chosen default)
   - Docker apt keyring + repo setup (the four commands you listed, each annotated with why it is needed) and `docker-ce`, `docker-compose-plugin`.
   - Clone `supabase/supabase`, configure `docker/.env`: `POSTGRES_PASSWORD`, `JWT_SECRET`, matching `ANON_KEY`/`SERVICE_ROLE_KEY`, `SITE_URL`, `API_EXTERNAL_URL`; `docker compose up -d`; Studio bound to localhost.
   - Apply `supabase/migrations/*.sql` in filename order via `docker exec -i supabase-db psql`; verify table + policies.
   - Deploy `sharvi-ai` into the edge-runtime volume and set its AI key in the Compose `.env` (the Lovable-managed key is not available on self-host); curl test.
3. **Frontend build and serve** (both paths)
   - `unzip` the archive in `/root/dam`, Node 20 via NodeSource, `npm ci`, write `.env` with the self-host URL and anon key, `npm run build`.
   - Publish `dist/` to `/var/www/dam`; nginx site template with SPA fallback, cache headers, gzip; certbot TLS and HTTPS redirect.
4. **Path B — keep Lovable Cloud** — the same section 3 only, using the existing `.env` values; Docker, Supabase clone, migrations and function deployment all omitted.
5. **Verification checklist** — homepage, deep-link refresh, service worker registered over HTTPS, a `sap_api_configs` read, a `sharvi-ai` call, SAP proxy reachable from a client browser.
6. **Operations** — rebuild/redeploy, `pg_dump` backup cron (Path A), log locations, rollback to the previous `dist` snapshot.
7. **Troubleshooting** — blank page from missing `VITE_*` at build time, 404 on refresh, stale PWA cache, 401 from PostgREST on key/JWT mismatch, edge-function CORS, blocked SAP proxy.
8. **Security callout** — `src/pages/Login.tsx` performs no real authentication and `src/lib/roles.ts` RBAC is client-side only; `sap_api_configs` RLS policies are `USING (true)` and the table stores SAP usernames/passwords in plain columns. Must be addressed before exposing the server beyond the VPN.

## Corrections to the earlier draft

Called out in the file: Docker and the Supabase stack are conditional on Path A, not universal; host PostgreSQL, Redis, PM2 and a systemd service were never needed since there is no Node runtime in production; git is optional when deploying from the zip.
