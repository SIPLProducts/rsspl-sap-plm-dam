# DEPLOYMENT_GUIDE.md — Deployment Knowledge Transfer

Create one new file at the project root: `DEPLOYMENT_GUIDE.md`, containing all 19 requested sections. No application code changes.

I'm in plan mode, so file creation needs your approval — approve this and the document gets written immediately.

## Content basis (verified from the repository)

- Frontend-only SPA: React 18 + Vite 5 + TypeScript, Tailwind + shadcn/ui, React Router v6, TanStack Query, `vite-plugin-pwa` (autoUpdate SW, manifest in `vite.config.ts`).
- No Dockerfile, docker-compose, nginx.conf, PM2/systemd unit, or CI workflow in the repo — each is marked "Not found in project," with recommended templates supplied in the deployment sections.
- Backend = Lovable Cloud (Supabase): table `sap_api_configs`, edge function `supabase/functions/sharvi-ai` (Deno, streams from Lovable AI Gateway via `LOVABLE_API_KEY`).
- SAP integration is browser-side through an external Render proxy (`x-proxy-secret` + Basic Auth), configured per endpoint and cached in `localStorage`; all `src/lib/sap*.ts` modules documented as the API layer.
- Auth: `src/pages/Login.tsx` navigates to `/` with no real authentication; access control is client-side demo RBAC in `src/lib/roles.ts` (6 roles). Flagged as a security risk.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` in `.env`, baked in at build time; `LOVABLE_API_KEY` is a server-side edge function secret.

## Document structure

1-9: overview, business problem, tech stack, folder structure, request/data flow, authentication, complete API/integration inventory, database schema, environment variables, build process — every claim tied to a file path.

10-17: Ubuntu deployment architecture (nginx + static build), Docker/compose templates, runtime dependencies, step-by-step deployment checklist, config file templates, risk register, exact Ubuntu commands (Node install, build, nginx, Certbot SSL, SPA fallback, service-worker cache headers), troubleshooting table.

18-19: architecture diagram (Mermaid, in-file) covering frontend, Lovable Cloud, Render proxy, SAP and AI Gateway; plus a deployment readiness score with what is ready, what is missing, and what must be verified before production.

Anything not determinable from the repository is written as "Not found in project."
