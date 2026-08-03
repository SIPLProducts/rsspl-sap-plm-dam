# DEPLOYMENT_GUIDE.md

Knowledge-transfer and deployment document for the **Sharvi's-DAM / SAP Plant Maintenance** web application.

Every statement below is derived from files in this repository. Where something does not exist in the repository, it is explicitly marked **"Not found in project."**

---

## 1. Project Overview

**What is this application?**

A single-page Progressive Web Application (PWA) that provides a modern web/tablet/mobile front end for **SAP Plant Maintenance (SAP PM)**, branded "Sharvi's-DAM — Sharvi's Digital Asset Management" (`index.html` `<title>` and `<meta name="description">`). The PWA manifest names it "SAP Plant Maintenance" / short name "Plant PM" (`vite.config.ts`).

The application is composed of ~70 route-level pages registered in `src/App.tsx`, grouped as:

| Group | Routes (from `src/App.tsx`) |
|---|---|
| Overview | `/` (Dashboard), `/calibration-due`, `/maintenance-due` |
| Operations | `/work-orders`, `/work-orders/create`, `/work-orders/:orderNumber`, `/notifications`, `/notifications/create`, `/notifications/:notificationNumber`, `/order-confirmation` |
| Asset Management | `/equipment`, `/functional-locations`, `/measuring-points`, `/measuring-documents`, `/work-centres` (+ their `/create` and detail routes) |
| Planning | `/characteristics`, `/bom`, `/classes`, `/maintenance-plans`, `/task-lists`, `/catalog` (+ `/create`) |
| Inventory / Procurement | `/permits`, `/purchase-requisition`, `/purchase-requisition/approvals`, `/purchase-requisition/create`, `/purchase-requisition/:prNumber`, `/stock` |
| KPI Reports | `/kpi/equipment-availability`, `/kpi/mtbf`, `/kpi/mttr`, `/kpi/maintenance-cost`, `/kpi/breakdown-frequency`, `/kpi/pm-compliance`, `/kpi/spare-life` |
| Admin / Misc | `/sap-integration` (API Settings), `/user-management`, `/help`, `/salient-features`, `/install`, `/sharvi-ai`, `/login`, `*` (NotFound) |

**Business problem it solves**

SAP GUI transactions (IW21/IW31/IE01/IL01/ME51N/ME53N …) are desktop-bound and unfriendly for shop-floor use. This application exposes those same PM processes as touch-friendly screens that run in a browser or as an installed PWA, calls SAP OData endpoints live, and adds capabilities that SAP GUI does not provide out of the box: KPI dashboards (`src/pages/kpi/*`), QR-code generation (`qrcode.react` dependency, used on Equipment), and an embedded AI assistant (`src/pages/SharviAI.tsx` + `supabase/functions/sharvi-ai`).

**Users** — implied by the demo role catalogue in `src/lib/roles.ts`: Admin, Planner, Production User, Maintenance Technician, Viewer/Auditor, Procurement User.

---

## 2. Technology Stack

Source: `package.json`, `vite.config.ts`, `tsconfig*.json`, `tailwind.config.ts`, `vitest.config.ts`.

### Frontend

| Concern | Technology | Version (package.json) |
|---|---|---|
| UI library | React + React DOM | `^18.3.1` |
| Language | TypeScript | `^5.8.3` |
| Build tool | Vite | `^5.4.19` |
| React compiler plugin | `@vitejs/plugin-react-swc` | `^3.11.0` |
| Routing | `react-router-dom` | `^6.30.1` |
| Server state | `@tanstack/react-query` | `^5.83.0` |
| Styling | Tailwind CSS + `tailwindcss-animate` + `@tailwindcss/typography` | `^3.4.17` |
| Component primitives | Radix UI (`@radix-ui/react-*`, ~28 packages) via shadcn/ui (`components.json`) | see `package.json` |
| Animation | `framer-motion` | `^12.35.1` |
| Charts | `recharts` | `^2.15.4` |
| Forms + validation | `react-hook-form`, `@hookform/resolvers`, `zod` | `^7.61.1` / `^3.10.0` / `^3.25.76` |
| Toasts | `sonner` + Radix toast (`src/hooks/use-toast.ts`) | `^1.7.4` |
| Icons | `lucide-react` | `^0.462.0` |
| QR codes | `qrcode.react` | `^4.2.0` |
| Markdown rendering | `react-markdown` | `^10.1.0` |
| Dates | `date-fns` | `^3.6.0` |
| PWA | `vite-plugin-pwa` | `^1.2.0` |
| Backend SDK | `@supabase/supabase-js` | `^2.98.0` |

### Backend

- **No Node.js / Express / Nest / Python backend exists in this repository.** Not found in project.
- Backend capability is provided by **Lovable Cloud (Supabase)**:
  - Postgres database — one table, `public.sap_api_configs` (`supabase/migrations/20260424032744_*.sql`).
  - One **Deno edge function**: `supabase/functions/sharvi-ai/index.ts`, using `https://deno.land/std@0.168.0/http/server.ts`.
- **External proxy service**: `https://mb21sapapis.onrender.com/proxy` (hard-coded as `RENDER_PROXY_URL` in `src/lib/sapConfig.ts`). Its source code is **not in this repository** — Not found in project.

### Tooling / QA

- ESLint 9 flat config (`eslint.config.js`), `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`.
- Vitest 3 + Testing Library + jsdom (`vitest.config.ts`, `src/test/setup.ts`). Only one test file exists: `src/test/example.test.ts`.
- PostCSS + Autoprefixer (`postcss.config.js`).
- `lovable-tagger` — dev-mode only Vite plugin (`vite.config.ts`, applied when `mode === "development"`).

---

## 3. Folder Structure

```text
.
├── index.html                     # Vite HTML entry, meta/OG tags, PWA head tags
├── vite.config.ts                 # Vite + SWC React + PWA plugin + "@" alias
├── vitest.config.ts               # jsdom test environment
├── tailwind.config.ts             # design tokens, content globs
├── postcss.config.js
├── eslint.config.js
├── components.json                # shadcn/ui generator config
├── tsconfig.json / .app.json / .node.json
├── package.json
├── .env                           # VITE_SUPABASE_* (build-time, committed)
├── public/                        # static assets copied verbatim to dist/
│   ├── favicon.ico, favicon.png
│   ├── pwa-icon-192.png, pwa-icon-512.png
│   ├── robots.txt, placeholder.svg
│   └── *.pptx / *.docx            # downloadable collateral
├── supabase/
│   ├── config.toml                # project_id only
│   ├── migrations/*.sql           # 2 migrations
│   └── functions/sharvi-ai/index.ts
└── src/
    ├── main.tsx                   # createRoot render of <App />
    ├── App.tsx                    # providers + router + RoleGuard
    ├── index.css, App.css         # Tailwind layers + design tokens
    ├── assets/                    # imported images (login artwork, logos)
    ├── components/
    │   ├── ui/                    # shadcn/ui primitives
    │   ├── layout/                # AppLayout, AppSidebar, HeaderBanner
    │   ├── shared/StatusBadges.tsx
    │   └── NavLink.tsx
    ├── data/mockData.ts           # fallback/demo datasets
    ├── hooks/                     # use-mobile, use-toast
    ├── integrations/supabase/     # client.ts + types.ts (AUTO-GENERATED)
    ├── lib/                       # SAP API layer + roles + utils
    ├── pages/                     # route components (incl. pages/kpi/*)
    ├── types/sap.ts               # SAP domain types
    └── test/                      # setup.ts, example.test.ts
```

`@` is aliased to `./src` (`vite.config.ts` → `resolve.alias`).

---

## 4. Application Flow (Frontend → Backend → Database)

There is no first-party application server. Three distinct outbound paths exist from the browser:

1. **Browser → Render proxy → SAP** (all PM transactional data)
2. **Browser → Supabase REST → Postgres** (API endpoint configuration only)
3. **Browser → Supabase Edge Function → Lovable AI Gateway** (Sharvi AI chat)

### Boot sequence

1. `index.html` loads `/src/main.tsx`.
2. `src/main.tsx` mounts `<App />` into `#root`.
3. `src/App.tsx` wraps the tree in `QueryClientProvider` → `TooltipProvider` → `Toaster`/`Sonner` → `BrowserRouter`.
4. On mount, `App` calls `fetchSapConfigs()` (`src/lib/sapConfig.ts`) to hydrate the SAP endpoint configuration from the database into `localStorage` (key `sap_api_configs`), because several pages read configs synchronously during render.
5. `/login` renders standalone; every other path renders inside `AppLayout` → `RoleGuard` → the inner `<Routes>`.

### SAP request path

`src/lib/sapConfig.ts` is the hub:

- `RENDER_PROXY_URL = 'https://mb21sapapis.onrender.com/proxy'`
- Configs are looked up by keyword + HTTP method from the cached list; each config carries `baseUrl`, `endpointPath`, `method`, `username`, `password`, `sapClient`, `timeout`, `connectionMode*`, `status`.
- Requests are sent to the Render proxy with header `x-proxy-secret: config.connectionModePassword` (`src/lib/sapConfig.ts`, `src/lib/sapWorkOrderLookup.ts`) plus SAP Basic Auth credentials; the proxy forwards them to the SAP gateway.
- Write operations (POST/PUT/PATCH) perform a `X-CSRF-Token` fetch via a preceding GET before the write.

### Sharvi AI path

`src/pages/SharviAI.tsx` posts to `` `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sharvi-ai` `` and consumes a streamed `text/event-stream` response. The edge function (`supabase/functions/sharvi-ai/index.ts`) injects a fixed SAP-PM system prompt and calls `https://ai.gateway.lovable.dev/v1/chat/completions` with model `google/gemini-2.5-flash`, `stream: true`, authorised by the server-side `LOVABLE_API_KEY`, and pipes the response body back with permissive CORS headers.

---

## 5. Authentication & Authorization

**There is no real authentication in this project.**

- `src/pages/Login.tsx` defines `handleLogin`, which calls `navigate('/')` (lines 140 and 147) without validating credentials against any identity provider. No `supabase.auth.signInWithPassword`, no OAuth, no session issuance appears anywhere in `src/`.
- `src/integrations/supabase/client.ts` configures `auth: { storage: localStorage, persistSession: true, autoRefreshToken: true }`, but no sign-in call is ever made, so requests to the database are made as the anonymous role.
- Authorization is **client-side only**, implemented in `src/lib/roles.ts`:
  - Role is stored in `localStorage` under `demo_user_role`, default `ADMIN` (`getCurrentRole`).
  - `ROLE_NAV_ACCESS` maps each of the 6 roles to allowed path prefixes; `ADMIN` uses the `'*'` wildcard.
  - `hasAccess(path, role)` does prefix matching; `isReadOnly()` returns true only for `VIEWER`.
  - `RoleGuard` in `src/App.tsx` redirects disallowed paths to `/` and shows an "Access denied" toast.
  - The sidebar (`src/components/layout/AppSidebar.tsx`) filters items using the same rules.
- Row Level Security on `sap_api_configs` is enabled but every policy is `USING (true) / WITH CHECK (true)` for SELECT, INSERT, UPDATE and DELETE (`supabase/migrations/20260424032744_*.sql`).

**Security consequence (must be addressed before production):** any visitor can change `localStorage.demo_user_role` to `ADMIN`, and anyone holding the publishable anon key (which ships in the JS bundle) can read or modify `sap_api_configs` — a table that stores SAP `username`, `password` and the proxy secret `connection_mode_password` in plain text columns.

JWT handling, refresh-token rotation, password hashing, MFA: **Not found in project.**

---

## 6. API Endpoints / Integrations Inventory

### 6.1 First-party HTTP server routes

**Not found in project.** The repository contains no Express/Fastify/Nest routes; all routes in `src/App.tsx` are client-side React Router paths.

### 6.2 Supabase Edge Function

| Function | Path | Method | Auth | Behaviour |
|---|---|---|---|---|
| `sharvi-ai` | `${VITE_SUPABASE_URL}/functions/v1/sharvi-ai` | `POST` (plus `OPTIONS` preflight) | Reads `LOVABLE_API_KEY` from the function environment; no user auth check in code | Accepts `{ messages }`, prepends the SAP-PM system prompt, streams from the Lovable AI Gateway. Returns 429 on rate limit, 402 on exhausted credits, 500 on gateway error. |

### 6.3 Database access from the client

Via `@supabase/supabase-js` (`src/integrations/supabase/client.ts`) against table `sap_api_configs`, used by `src/lib/sapConfig.ts` (`fetchSapConfigs`, plus persistence from the `/sap-integration` page).

### 6.4 SAP integration modules (`src/lib/`)

All of these build requests routed through the Render proxy:

| Module | Responsibility |
|---|---|
| `sapConfig.ts` | Config store (Supabase + localStorage), `RENDER_PROXY_URL`, shared proxy caller, CSRF handling |
| `sapWorkOrderLookup.ts` / `sapWorkOrderCreate.ts` / `sapWorkOrderChange.ts` | Work order read / IW31 create / IW32 change |
| `sapNotificationCreate.ts` / `sapNotificationChange.ts` | Notification create / change (QMNUM zero-padded to 12 digits) |
| `sapOrderConfirmation.ts` | Order confirmation posting |
| `sapEquipmentChange.ts` | Equipment master change |
| `sapFunctionalLocations.ts` / `sapFunctionalLocationCreate.ts` / `sapFunctionalLocationChange.ts` | Functional location read / create / change |
| `sapTaskListCreate.ts` | Task list create |
| `sapPurchaseRequisitionList.ts` / `sapPurchaseRequisitionCreate.ts` / `sapPurchaseRequisitionChange.ts` | PR list & pending PR, ME51N create, ME53N/ME52N change |
| `sapStockLookup.ts` | Stock/material availability |
| `notificationStore.ts` | Local notification cache |

Concrete SAP endpoint paths are **data, not code** — they live in the `sap_api_configs` table and are maintained from the `/sap-integration` screen. The only path literal committed to the repo is in migration `20260426111333_*.sql`: `/analytics/workorder/order?sap-client=100`.

### 6.5 External services contacted

| Service | URL | Called from |
|---|---|---|
| Render SAP proxy | `https://mb21sapapis.onrender.com/proxy` | Browser (`src/lib/sap*.ts`) |
| Supabase REST / Functions | `https://bpqcynwazsapsmsumfqe.supabase.co` (`.env`) | Browser |
| Lovable AI Gateway | `https://ai.gateway.lovable.dev/v1/chat/completions` | Edge function only |
| Social preview image host | `storage.googleapis.com` (OG image in `index.html`) | Crawlers |

---

## 7. Database

Source of truth: `supabase/migrations/`.

### Table `public.sap_api_configs`

| Column | Type | Default |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `name` | `text` NOT NULL | `''` |
| `description` | `text` NOT NULL | `''` |
| `base_url` | `text` NOT NULL | `''` |
| `endpoint_path` | `text` NOT NULL | `''` |
| `method` | `text` NOT NULL | `'GET'` |
| `auth_type` | `text` NOT NULL | `'Basic Auth'` |
| `sap_client` | `text` NOT NULL | `''` |
| `timeout` | `text` NOT NULL | `'30000'` |
| `connection_mode` | `text` NOT NULL | `''` |
| `connection_mode_url` | `text` NOT NULL | `''` |
| `connection_mode_password` | `text` NOT NULL | `''` (used as `x-proxy-secret`) |
| `username` | `text` NOT NULL | `''` (SAP user) |
| `password` | `text` NOT NULL | `''` (SAP password, plain text) |
| `status` | `text` NOT NULL | `'Inactive'` |
| `fields` | `jsonb` NOT NULL | `'[]'::jsonb` |
| `response_preview` | `text` NOT NULL | `''` |
| `created_at` / `updated_at` | `timestamptz` NOT NULL | `now()` |

- **RLS**: enabled, with four fully public policies (`USING (true)` / `WITH CHECK (true)`).
- **Trigger**: `update_sap_api_configs_updated_at` BEFORE UPDATE → `public.update_updated_at_column()`.
- **Second migration** (`20260426111333_*.sql`): data-only `UPDATE` fixing the "Get Work Orders" endpoint path.
- Generated types: `src/integrations/supabase/types.ts` (`PostgrestVersion: "14.4"`). No other tables, no views, no storage buckets, no additional functions.
- Auth/user tables, `user_roles` table, seed scripts: **Not found in project.**

---

## 8. Environment Variables

### Build-time (client, `.env` at project root — values are embedded in the bundle)

| Variable | Purpose | Consumed by |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL; also base for the edge-function URL | `src/integrations/supabase/client.ts`, `src/pages/SharviAI.tsx` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key | `src/integrations/supabase/client.ts` |
| `VITE_SUPABASE_PROJECT_ID` | Project reference id | `.env` (not read by `src/` code) |

Only variables prefixed `VITE_` are exposed by Vite, and they are **inlined at build time** — changing them requires a rebuild, not a restart. They are public by design; database protection depends on RLS (which, as noted in §5, is currently permissive).

### Server-side (edge function environment, not in the repo)

| Variable | Purpose |
|---|---|
| `LOVABLE_API_KEY` | Authorises the AI Gateway call in `supabase/functions/sharvi-ai/index.ts` |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL` | Provisioned automatically for edge functions; not referenced by the function code |

`.env.example`: **Not found in project.**
Any `PORT`, `NODE_ENV`, SMTP, or third-party API-key variables: **Not found in project.**

---

## 9. Build Process

Scripts in `package.json`:

| Script | Command | Purpose |
|---|---|---|
| `dev` | `vite` | Dev server, host `::`, port `8080`, HMR overlay disabled (`vite.config.ts`) |
| `build` | `vite build` | Production build → `dist/` (Vite default `outDir`) |
| `build:dev` | `vite build --mode development` | Unminified/dev-mode build |
| `preview` | `vite preview` | Serves `dist/` locally for smoke testing |
| `lint` | `eslint .` | Lint |
| `test` / `test:watch` | `vitest run` / `vitest` | Unit tests (one test file present) |

Build output: a fully static bundle — `dist/index.html`, hashed `dist/assets/*.js|css`, everything from `public/`, plus PWA artefacts generated by `vite-plugin-pwa` (`sw.js`, `workbox-*.js`, `manifest.webmanifest`). Workbox config precaches `**/*.{js,css,html,ico,png,svg,woff2}` and denies navigation fallback for `^/~oauth` (`vite.config.ts`). `registerType: "autoUpdate"`.

No custom `outDir`, no `base` path override — the app assumes it is served from the domain root `/`.

---

## 10. Deployment Architecture (recommended for Ubuntu)

Because the build output is static, the correct Ubuntu deployment is **nginx serving `dist/` with SPA fallback and TLS**. No Node process needs to run in production.

```text
Browser / installed PWA
        │  HTTPS (443)
        ▼
  Ubuntu server — nginx
   • serves /var/www/dam/dist
   • try_files ... /index.html   (SPA fallback)
   • TLS via Let's Encrypt
        │
        ├──► https://mb21sapapis.onrender.com/proxy ──► SAP Gateway (OData)
        ├──► https://<project>.supabase.co/rest/v1   ──► Postgres (sap_api_configs)
        └──► https://<project>.supabase.co/functions/v1/sharvi-ai ──► Lovable AI Gateway
```

Important consequences of this topology:

- The client's network/firewall must permit **outbound HTTPS from end-user browsers** (not just from the server) to the Render proxy, Supabase, and — indirectly — SAP. The Ubuntu server is only a file host.
- If the client requires that SAP traffic never leave their network, the Render proxy must be re-hosted inside their perimeter and `RENDER_PROXY_URL` in `src/lib/sapConfig.ts` changed (it is hard-coded, not an env var).

Existing PM2 config, systemd unit, load-balancer config, or reverse-proxy file in the repo: **Not found in project.**

---

## 11. Docker Setup

**Not found in project** — there is no `Dockerfile`, `.dockerignore`, `docker-compose.yml`, or container registry configuration in this repository.

If containerisation is required, the following templates match the build described in §9. They are recommendations, not existing repository files.

`Dockerfile`:

```dockerfile
# ---- build ----
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- serve ----
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

`docker-compose.yml`:

```yaml
services:
  dam-web:
    build: .
    image: dam-web:latest
    restart: unless-stopped
    ports:
      - "8080:80"
```

Note: `VITE_*` variables are baked in at `npm run build`, so they must be present as build args/`.env` during the image build — injecting them at container runtime has no effect.

---

## 12. Runtime Dependencies

| Requirement | Detail | Evidence |
|---|---|---|
| Node.js | Required only to build. Vite 5 requires Node 18+; Node 20 LTS recommended. No `engines` field or `.nvmrc` in the repo — **Not found in project.** | `package.json` |
| Package manager | `npm` (`package-lock.json` is the lockfile convention for this template; use `npm ci`) | `README.md` |
| Web server (production) | Any static file server with SPA fallback; nginx recommended | §9 output is static |
| Database | Managed Postgres via Lovable Cloud/Supabase — not self-hosted on the Ubuntu box | `supabase/` |
| Deno | Only inside the managed edge-function runtime; not installed on the client server | `supabase/functions/sharvi-ai/index.ts` |
| Redis / message queue / cron | **Not found in project.** | — |
| TLS | Required: the app is a PWA (service workers require HTTPS or localhost) and uses cross-origin fetches | `vite.config.ts` PWA plugin |

---

## 13. Deployment Checklist (Ubuntu, step by step)

1. Confirm outbound HTTPS from the browser network to: the Supabase project URL, `mb21sapapis.onrender.com`, and the SAP gateway host used by the proxy.
2. Install Node.js 20 LTS and nginx on the server (commands in §16).
3. Clone the repository to `/opt/dam-src` (or build on a CI machine and ship only `dist/`).
4. Create/verify `.env` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`. **Never blank these** — the generated client has no missing-value guard and the app will silently break.
5. `npm ci` then `npm run build`.
6. Deploy `dist/` to `/var/www/dam/dist` (`rsync -a --delete`).
7. Install the nginx site config from §14, `nginx -t`, reload.
8. Issue TLS certificates with Certbot; confirm HTTP→HTTPS redirect.
9. Verify SPA deep links (e.g. reload directly on `/purchase-requisition/approvals`).
10. Verify PWA install: `manifest.webmanifest` and `sw.js` return 200 and `sw.js` is served with `Cache-Control: no-cache`.
11. Open `/sap-integration` and load/verify the SAP endpoint configurations (base URL, path, method, SAP client, credentials, proxy secret, status = Active).
12. Smoke-test one read (Work Orders list) and one write (create Notification) to confirm the CSRF flow works end to end.
13. Smoke-test `/sharvi-ai` to confirm the edge function streams.
14. Confirm role switching behaves as expected — and read §15 before treating it as access control.
15. Record a rollback point: keep the previous `dist/` directory so a rollback is an `rsync` swap plus nginx reload.

---

## 14. Configuration Files Required

Present in the repository: `vite.config.ts`, `tsconfig*.json`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js`, `components.json`, `vitest.config.ts`, `supabase/config.toml` (contains only `project_id`), `.env`.

Absent and required for a self-hosted deployment (**Not found in project** — templates below):

`/etc/nginx/sites-available/dam`:

```nginx
server {
    listen 80;
    server_name dam.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name dam.example.com;

    ssl_certificate     /etc/letsencrypt/live/dam.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dam.example.com/privkey.pem;

    root /var/www/dam/dist;
    index index.html;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;

    # Hashed build assets: immutable
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    # Service worker and manifest must never be cached hard,
    # otherwise clients never receive new builds.
    location = /sw.js            { add_header Cache-Control "no-cache"; }
    location = /manifest.webmanifest { add_header Cache-Control "no-cache"; }
    location = /index.html       { add_header Cache-Control "no-cache"; }

    # SPA fallback for React Router deep links
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Optional `systemd` unit: not needed — nothing long-running is deployed. **Not found in project.**

---

## 15. Security Considerations & Risks

| # | Risk | Evidence | Severity | Mitigation |
|---|---|---|---|---|
| 1 | No authentication. `handleLogin` navigates to `/` without verifying anything. | `src/pages/Login.tsx:140,147` | Critical | Implement real auth (Supabase email/password or SSO) and gate routes on a server-verified session. |
| 2 | Authorization is client-side and user-editable (`localStorage.demo_user_role`, default `ADMIN`). | `src/lib/roles.ts` | Critical | Move roles into a server-side `user_roles` table with a `SECURITY DEFINER` `has_role()` function and enforce via RLS. |
| 3 | SAP credentials and the proxy secret are stored in plain-text columns in a table that is world-readable. | migration `20260424032744_*.sql`, `sap_api_configs.username/password/connection_mode_password` | Critical | Restrict RLS to authenticated admins, or move credentials into edge-function secrets and proxy SAP calls server-side. |
| 4 | Fully permissive RLS: SELECT/INSERT/UPDATE/DELETE all `USING (true)`. | same migration | Critical | Replace with role-scoped policies. |
| 5 | SAP calls originate in the browser, so SAP Basic Auth headers and the `x-proxy-secret` are visible in DevTools. | `src/lib/sapConfig.ts`, `src/lib/sapWorkOrderLookup.ts` | High | Terminate SAP auth on a server-side proxy the browser cannot read secrets from. |
| 6 | Edge function allows `Access-Control-Allow-Origin: *` and performs no caller authentication — anyone can consume AI credits. | `supabase/functions/sharvi-ai/index.ts` | High | Restrict CORS origin and require a verified JWT. |
| 7 | External dependency on a third-party Render instance, hard-coded and outside the client's control. | `src/lib/sapConfig.ts` `RENDER_PROXY_URL` | High | Re-host the proxy in the client estate and make the URL configurable. |
| 8 | No CSP, HSTS, `X-Frame-Options`, or other security headers anywhere. | Not found in project | Medium | Add response headers in nginx. |
| 9 | No CI, no automated security or dependency scanning; a single unit test. | Not found in project; `src/test/example.test.ts` | Medium | Add CI with `npm run lint`, `npm run test`, `npm audit`. |
| 10 | Aggressive service-worker precaching can strand users on an old build if `sw.js`/`index.html` are cached by nginx or a CDN. | `vite.config.ts` workbox config | Medium | Use the cache headers in §14. |

---

## 16. Ubuntu Server Deployment Commands

Tested-shape commands for Ubuntu 22.04/24.04. These are recommendations; no deployment script exists in the repository (**Not found in project**).

```bash
# 1. System packages
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nginx

# 2. Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v

# 3. Source
sudo mkdir -p /opt/dam-src && sudo chown "$USER":"$USER" /opt/dam-src
git clone <repository-url> /opt/dam-src
cd /opt/dam-src

# 4. Environment (values from the Lovable Cloud project)
cat > .env <<'EOF'
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<publishable-anon-key>"
VITE_SUPABASE_PROJECT_ID="<project-ref>"
EOF

# 5. Install, verify, build
npm ci
npm run lint
npm run test
npm run build          # -> /opt/dam-src/dist

# 6. Publish
sudo mkdir -p /var/www/dam
sudo rsync -a --delete dist/ /var/www/dam/dist/
sudo chown -R www-data:www-data /var/www/dam

# 7. nginx (config from section 14)
sudo cp deploy/nginx.conf /etc/nginx/sites-available/dam   # create this file from the template
sudo ln -sf /etc/nginx/sites-available/dam /etc/nginx/sites-enabled/dam
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# 8. TLS
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d dam.example.com
sudo systemctl status certbot.timer     # auto-renewal

# 9. Firewall
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable

# 10. Redeploy after a code change
cd /opt/dam-src && git pull && npm ci && npm run build \
  && sudo rsync -a --delete dist/ /var/www/dam/dist/ \
  && sudo systemctl reload nginx
```

Edge function and database changes are **not** deployed by the above — they live in the managed Lovable Cloud backend and deploy from the Lovable project.

---

## 17. Troubleshooting Guide

| Symptom | Likely cause | Fix |
|---|---|---|
| Blank white page, console shows a Supabase URL of `undefined` | `.env` missing at build time; `src/integrations/supabase/client.ts` has no guard | Restore `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` and rebuild |
| 404 when reloading a deep link such as `/kpi/mtbf` | SPA fallback missing in nginx | Add `try_files $uri $uri/ /index.html;` (§14) |
| Old UI persists after deploy | Service worker precache + hard-cached `index.html`/`sw.js` | Apply the `no-cache` headers in §14; users can also load `/?` after a hard reload to fetch the new SW |
| All SAP screens show mock data / "Mock Data" badge | No matching config row, or `status` is `Inactive` | Open `/sap-integration`, verify the config name keyword, method and `Active` status |
| SAP calls return 401 | Wrong SAP `username`/`password`, or wrong `sap_client` on the config row | Correct the row on `/sap-integration` |
| SAP calls return 403 on POST/PUT | Missing or stale `X-CSRF-Token` | The libs pre-fetch the token via GET; confirm the GET config for the same object exists and is Active |
| Proxy returns 401/403 before reaching SAP | `x-proxy-secret` mismatch — it is sourced from `connection_mode_password` | Align the value with the Render proxy's expected secret |
| First SAP call of the day is very slow or times out | Render free-tier cold start | Keep the proxy warm, or re-host it |
| CORS error calling the edge function | Wrong function URL or a preflight blocked upstream | Confirm `VITE_SUPABASE_URL`; the function itself allows `*` and handles `OPTIONS` |
| Sharvi AI returns 429 | AI Gateway rate limit (handled explicitly in the function) | Retry shortly |
| Sharvi AI returns 402 | AI credits exhausted | Top up the workspace |
| Sharvi AI returns 500 "LOVABLE_API_KEY is not configured" | Secret missing in the function environment | Provision `LOVABLE_API_KEY` in the backend |
| Access-denied toast on a legitimate page | Role prefix missing from `ROLE_NAV_ACCESS` | Add the path in `src/lib/roles.ts`; note this is not a security control |
| PWA will not install | Site not served over HTTPS, or manifest/icons 404 | Complete Certbot; confirm `/pwa-icon-192.png` and `/pwa-icon-512.png` return 200 |
| Build fails on the server with an OOM kill | Low-RAM VM | Add swap or build on CI and ship `dist/` |

---

## 18. Architecture Diagram

```mermaid
graph TD
    subgraph Client["Client device - browser or installed PWA"]
        UI["React 18 SPA<br/>Vite build, React Router v6<br/>TanStack Query, shadcn/ui"]
        SW["Service Worker<br/>vite-plugin-pwa, autoUpdate"]
        LS["localStorage<br/>sap_api_configs cache<br/>demo_user_role"]
    end

    subgraph Ubuntu["Ubuntu server"]
        NGX["nginx<br/>static dist/ + SPA fallback + TLS"]
    end

    subgraph Cloud["Lovable Cloud - Supabase"]
        REST["PostgREST /rest/v1"]
        DB[("Postgres<br/>public.sap_api_configs")]
        FN["Edge Function: sharvi-ai<br/>Deno"]
    end

    subgraph External["External services"]
        PROXY["Render proxy<br/>mb21sapapis.onrender.com/proxy<br/>x-proxy-secret + Basic Auth"]
        SAP["SAP PM Gateway<br/>OData services"]
        AIGW["Lovable AI Gateway<br/>google/gemini-2.5-flash"]
    end

    UI -->|initial load| NGX
    NGX -->|dist assets| UI
    UI <--> SW
    UI <--> LS

    UI -->|fetchSapConfigs / save configs| REST
    REST --> DB

    UI -->|SAP reads and writes<br/>CSRF pre-fetch on writes| PROXY
    PROXY --> SAP

    UI -->|POST /functions/v1/sharvi-ai<br/>SSE stream| FN
    FN -->|LOVABLE_API_KEY| AIGW
```

---

## 19. Deployment Readiness Score

**Score: 5 / 10** — technically deployable today as a static site; not acceptable for production handling live SAP write operations until the authentication and credential-storage issues in §15 are resolved.

### Already ready

- Deterministic, dependency-complete static build (`npm ci && npm run build`) with no runtime server to operate.
- Complete, working feature surface: ~70 routes, live SAP read/write modules with CSRF handling, KPI reporting, PWA packaging.
- Backend is managed: schema versioned in `supabase/migrations/`, edge function versioned in `supabase/functions/`, generated DB types committed.
- Configuration is externalised into the database and editable at runtime from `/sap-integration` — no rebuild needed to repoint SAP endpoints.
- Lint and test tooling wired up; TypeScript throughout.

### Missing

- Real authentication — **Not found in project**.
- Server-enforced authorization / `user_roles` table — **Not found in project**.
- Restrictive RLS policies (current policies are `USING (true)`).
- `Dockerfile`, `docker-compose.yml`, `nginx.conf`, systemd unit, deploy script — all **Not found in project** (templates supplied in §11, §14, §16).
- CI/CD pipeline, `.env.example`, `engines`/`.nvmrc` pin, `CHANGELOG`, runbook — **Not found in project**.
- Meaningful test coverage (one placeholder test), error boundary, centralised logging/monitoring — **Not found in project**.
- Security headers (CSP/HSTS) — **Not found in project**.

### Must be verified before production

1. Authentication and server-side role enforcement are implemented and tested.
2. SAP credentials are no longer readable by anonymous clients; RLS on `sap_api_configs` is locked down.
3. Ownership, availability SLA and network placement of `mb21sapapis.onrender.com` — and whether the client mandates re-hosting it inside their network (requires editing `RENDER_PROXY_URL` in `src/lib/sapConfig.ts`).
4. SAP gateway reachability, SAP client number, service user authorisations, and CSRF behaviour in the client's SAP landscape.
5. TLS certificate issuance and renewal on the target hostname (PWA requires HTTPS).
6. Cache headers for `sw.js` / `index.html` verified against a real second deployment, so existing installs update.
7. `.env` values point at the correct backend project for the target environment, and the build was produced with them.
8. Edge function secret `LOVABLE_API_KEY` present, and CORS on `sharvi-ai` narrowed to the production origin.
9. Backup/restore procedure for the database and a rollback procedure for `dist/`.
10. Plant code hard-coded to `1710` across screens is correct for the target site.
