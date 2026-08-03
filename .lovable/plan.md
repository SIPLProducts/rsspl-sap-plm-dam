# Ubuntu Deployment with Self-Hosted Supabase

Deliverable: one new file at the project root, `DEPLOYMENT_UBUNTU_SELFHOSTED.md`, containing the full copy-paste deployment runbook for the client's Ubuntu server, starting from the zip already at `/root/dam`. No application code changes.

## What the repository actually requires

- Frontend: React 18 + Vite 5 + TypeScript SPA. Build with `npm run build` (from `package.json`), output `dist/`, served by nginx as static files. SPA fallback needed for React Router deep links.
- PWA: `vite-plugin-pwa` in `vite.config.ts` emits `sw.js` and manifest, so nginx needs no-cache headers on `index.html` and `sw.js`, long cache on hashed assets.
- Build-time env vars (baked into the bundle, read in `src/integrations/supabase/client.ts`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`. These must point at the self-hosted Supabase before running the build.
- Backend: self-hosted Supabase (Docker) providing Postgres + PostgREST + Kong gateway + Edge Runtime.
  - Schema: 2 migrations in `supabase/migrations/` (creates `sap_api_configs`, its RLS policies and the `update_updated_at_column` trigger).
  - Edge function: `supabase/functions/sharvi-ai` (Deno, streams from an AI gateway using the `LOVABLE_API_KEY` env var). On self-host this runs in Supabase's edge-runtime container and needs that key, or the Sharvi AI page stays non-functional.
- SAP: browser-side calls go to the external Render proxy `https://mb21sapapis.onrender.com/proxy` (`src/lib/sapConfig.ts`), per-endpoint config rows come from `sap_api_configs`. The server must allow outbound HTTPS to that proxy, or the proxy must be re-hosted on-prem and the config rows updated.

## Guide contents (all commands Ubuntu 22.04/24.04, run as root)

1. Server prep: apt update, unzip, curl, git, ufw rules (22/80/443), timezone.
2. Unpack `/root/dam/<source>.zip` into `/root/dam/app`, verify tree.
3. Install Docker Engine + Compose plugin.
4. Self-host Supabase: clone `supabase/supabase`, copy `docker/.env.example`, generate `POSTGRES_PASSWORD`, `JWT_SECRET`, and matching `ANON_KEY` / `SERVICE_ROLE_KEY`, set `SITE_URL`/`API_EXTERNAL_URL`, `docker compose up -d`, health check on Kong port 8000, Studio port 3000 bound to localhost only.
5. Apply the two migrations: `docker exec -i supabase-db psql -U postgres -d postgres < file.sql` for each, in filename order; verify the table and policies exist.
6. Deploy the edge function: copy `supabase/functions/sharvi-ai` into the edge-runtime volume, add `LOVABLE_API_KEY` (or the client's AI provider key) to the Supabase `.env`, restart the functions container, curl-test it.
7. Install Node 20 via NodeSource; `npm ci`.
8. Create the production `.env` with the three `VITE_*` values pointing at `https://<domain>` API gateway and the self-host anon key; run `npm run build`.
9. Publish `dist/` to `/var/www/dam` and install the nginx site: SPA `try_files ... /index.html`, `/functions/v1/` and `/rest/v1/` reverse-proxied to Kong `127.0.0.1:8000`, gzip, cache headers, `client_max_body_size`.
10. TLS with Certbot; force HTTPS redirect; confirm PWA installability requires HTTPS.
11. Post-deploy verification checklist: homepage, deep-link refresh, service worker registration, a `sap_api_configs` read, an edge-function call, SAP proxy reachability from the browser.
12. Operations: rebuild/redeploy procedure, `docker compose` restart policy, Postgres `pg_dump` backup cron, log locations, rollback to previous `dist` snapshot.
13. Troubleshooting table: blank page (missing `VITE_*` at build time), 404 on refresh, stale PWA cache, 401 from PostgREST (wrong anon key/JWT secret), CORS on the edge function, SAP proxy blocked by firewall.
14. Known gaps flagged explicitly: no Dockerfile, docker-compose, nginx.conf or CI workflow exists in this repository ("Not found in project") — the guide supplies templates; login in `src/pages/Login.tsx` performs no real authentication and RBAC in `src/lib/roles.ts` is client-side only, which must be addressed before production exposure.

## Notes

- The self-hosted anon key differs from the current cloud one in `.env`; the guide makes regenerating and substituting it an explicit step.
- Self-hosted Supabase has no dashboard-managed secrets — function secrets are plain entries in the Docker `.env`.
