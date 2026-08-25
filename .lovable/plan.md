# Local SAP Middleware on Port 3009 + Downloadable Package

The middleware already exists in the project (`middleware/`): an Express proxy that forwards calls to any SAP host, handles Basic Auth, the SAP CSRF token/cookie handshake for writes, self-signed TLS tolerance, CORS, and a shared `x-proxy-secret`. Nothing about SAP is hardcoded in it, so one instance serves DEV/QAS/PRD.

## Changes

1. Default port becomes **3009** everywhere:
   - `middleware/.env.example`: `PORT=3009`
   - `middleware/server.js`: fallback port `3009`
   - `middleware/README.md`: all commands/examples (`curl http://localhost:3009/health`, `ngrok http 3009`)
   - Middleware Configuration tab: default "Middleware Port" placeholder/value `3009`
2. Rebuild the downloadable ZIP at `/mnt/documents/sap-local-middleware-3009.zip` (server.js, package.json, .env.example, README.md — no `.env`, no `node_modules`) and verify its contents.

## Where SAP connection details go (no code changes to switch systems)

All of it lives in **API Settings** (`/sap-integration`), which is already global:

- **SAP Systems tab** — one record per environment: Environment (DEV/QAS/PRD), SAP Base URL (`http://<ip>:<port>`), SAP Client, Username, Password. Switching the active environment repoints every screen instantly.
- **Middleware Configuration tab** — Connection Mode `Via Proxy Server`, Deployment Mode `Local`, Middleware Port `3009`, Node.js Middleware URL = your ngrok HTTPS URL (the app appends `/proxy`), Proxy Secret = the `PROXY_SECRET` from the middleware `.env`.
- **APIs tab** — each endpoint only stores its path, method, headers/query and body template; host and credentials are inherited from the active SAP system, and the tunnel details from the middleware tab.

Changing a SAP IP is a single Base URL edit on that system record.

## Run steps (documented in the README)

```text
cd middleware
npm install
cp .env.example .env      # set PROXY_SECRET, ALLOWED_ORIGINS, SAP_INSECURE_TLS
npm start                 # listening on http://localhost:3009
ngrok http 3009           # copy the HTTPS URL into API Settings -> Middleware
```

## Out of scope

- No change to endpoint definitions, navigation, or any app screen other than the middleware port default.
- The uploaded Functional Location API PDF is not used in this change; say the word and I'll register those endpoints in the APIs tab as a follow-up.
