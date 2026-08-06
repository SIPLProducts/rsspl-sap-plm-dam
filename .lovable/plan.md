# Local SAP Middleware (ngrok) + Multi-System Configuration

Goal: run a small proxy on your own machine that talks to SAP on the internal network, expose it with ngrok, and point the app at it purely through API Settings — no code changes when the SAP system changes.

## What gets delivered

A new folder in the repo, `middleware/`, containing a self-contained Node.js service (not part of the React build, runs on your local server):

- `middleware/server.js` — Express proxy exposing:
  - `POST /proxy` — the contract the app already uses: body `{ url, method, headers, timeout, body }`, returns `{ status, headers, body }`.
  - `GET /health` — quick reachability check for ngrok/App testing.
  - Shared-secret check on the `x-proxy-secret` header; requests without the correct secret are rejected with 401.
  - CORS enabled for the app origins (preview, published, custom domain) plus `*` option for testing.
  - SAP specifics handled server-side: Basic Auth pass-through, `sap-client` query parameter, `X-CSRF-Token: Fetch` on GET with cookie + token capture, and re-sending that token/cookie pair on POST/PUT/PATCH so SAP write calls succeed.
  - Self-signed SAP certificate tolerance via a config flag (`SAP_INSECURE_TLS=true`).
  - Request/response logging with credentials redacted.
- `middleware/package.json` — deps `express`, `cors`, `axios`, `dotenv`, and `npm start`.
- `middleware/.env.example` — `PORT`, `PROXY_SECRET`, `ALLOWED_ORIGINS`, `SAP_INSECURE_TLS`.
- `middleware/README.md` — install, run, ngrok (`ngrok http 3001`), Windows-service/PM2 notes, and troubleshooting (401, timeout, CSRF 403, TLS errors).

Nothing about the SAP host/IP/port/credentials is hardcoded in the middleware — it forwards whatever target URL and headers the app sends, so one running middleware serves any number of SAP systems.

## Where the connection details go (API Settings)

In the app, SAP Integration → each API configuration already carries every field needed:

| Field in API Settings | What to enter |
| --- | --- |
| Base URL | SAP host/IP + port, e.g. `http://10.20.30.40:8000` |
| Endpoint Path | OData path, e.g. `/sap/opu/odata/sap/ZPM_SRV/NotificationSet` |
| Method | GET / POST / PUT / PATCH |
| Auth Type + Username / Password | SAP Basic Auth user for that system |
| SAP Client | e.g. `100` |
| Timeout | ms, default `30000` |
| Connection Mode | `Proxy Tunnel` (local middleware) |
| Connection Mode URL | your ngrok URL, e.g. `https://abc123.ngrok-free.app` (the app appends `/proxy`) |
| Connection Mode Password | the `PROXY_SECRET` value from the middleware `.env` |
| Status | Active |

Switching SAP environments = editing Base URL / credentials / SAP Client on the configs (or activating a different set) in API Settings. Configs are stored in the backend and cached locally, so the change takes effect immediately for every user, with no rebuild.

## Multi-SAP-system support

Two small app-side additions so several SAP systems can coexist cleanly:

1. **System label on each config** — an optional `system` field (e.g. `DEV`, `QAS`, `PRD`) shown in the config list, and a filter/badge in the API Settings table so it's obvious which environment a config targets.
2. **Active-system selector** — a dropdown in API Settings that sets the current SAP system; config lookup (`findActiveConfig`) prefers configs whose `system` matches the selected one, falling back to the current behaviour when unset. This lets you keep DEV/QAS/PRD configs side by side and switch with one click.

The database table gains one nullable `system` text column; existing configs keep working unchanged.

## Technical notes

- Middleware is intentionally protocol-dumb — it never stores SAP hosts or credentials; the app sends them per request. Credentials still travel from browser → ngrok → middleware, so the shared secret and HTTPS ngrok URL are mandatory.
- Contract matches `src/lib/sapConfig.ts` (`callSapViaProxy`), so all existing `sapX` modules work against local middleware with no changes.
- ngrok free URLs rotate on restart; a reserved/static domain (or a fixed reverse proxy) is recommended so API Settings doesn't need editing after each restart.
- Security caveat worth flagging: SAP credentials are currently held in browser-visible config rows. Moving credential storage server-side is a separate follow-up if you want it.
