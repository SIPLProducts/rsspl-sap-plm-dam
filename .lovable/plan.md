# Deployment Knowledge Transfer Report

Produce a full technical handover document for deploying this app on a client Ubuntu server, covering all 19 requested sections, based strictly on what is in the repository.

## What gets delivered

1. `DEPLOYMENT_GUIDE.md` at the project root — the complete 19-section report, version-controlled with the code.
2. `SAP_PM_DAM_Deployment_KT.docx` — the same report as a formatted Word document for sharing with the client/IT team.
3. A Mermaid architecture diagram (Section 18) rendered inline in chat and embedded in both files.

No application code is changed. This is documentation only.

## Key findings the report will be built on (verified from the code)

- **Frontend-only SPA**: React 18 + Vite 5 + TypeScript, Tailwind + shadcn/ui (Radix), React Router v6, TanStack Query, framer-motion, recharts, `vite-plugin-pwa` (installable PWA, autoUpdate service worker).
- **No Node/Express backend, no Dockerfile, no docker-compose, no nginx.conf, no PM2/systemd config, no CI workflows in the repo** — the report will state this explicitly and supply the missing artifacts as recommended templates in Sections 10/11/16.
- **Backend = Lovable Cloud (Supabase)**: one table `sap_api_configs` (public read/write policies, no auth-scoped RLS), one edge function `sharvi-ai` (Deno, streams from Lovable AI Gateway using `LOVABLE_API_KEY`).
- **SAP integration is browser-side**, routed through an external Render proxy (`https://mb21sapapis.onrender.com/proxy`, `x-proxy-secret` header + Basic Auth), configured per-endpoint from the API Settings page and cached in `localStorage`. All `src/lib/sap*.ts` modules are documented as the "API layer".
- **Authentication**: `src/pages/Login.tsx` navigates to `/` without Supabase auth; access control is a client-side demo RBAC in `src/lib/roles.ts` (6 roles in `localStorage`, sidebar filtering + `RoleGuard` route guard). The report will flag this as a security risk, not real auth.
- **Env vars**: only three, all `VITE_`-prefixed and baked into the bundle at build time (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`); plus `LOVABLE_API_KEY` as a server-side edge function secret.

## Report structure

Sections 1-9 (overview, stack, folders, workflow, auth, API inventory, database, env vars, build) describe the project as it exists, each claim tied to a file path.

Sections 10-17 (deployment architecture, Docker, runtime dependencies, checklist, config files, risks, Ubuntu commands, troubleshooting) give a concrete `nginx` + static-build deployment path for Ubuntu, with ready-to-paste `nginx.conf`, optional `Dockerfile`/`docker-compose.yml`, Certbot SSL steps, SPA fallback and service-worker cache-header notes, and a diagnosis/fix table per error class.

Sections 18-19 give the architecture diagram and a deployment readiness score with an explicit list of what is ready, what is missing, and what must be verified (real authentication, RLS hardening, the hardcoded Render proxy URL, credentials stored in a public-readable table).

Anything not determinable from the repository is marked "Not found in the project" rather than assumed.
