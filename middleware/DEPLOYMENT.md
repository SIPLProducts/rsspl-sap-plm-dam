# Client server deployment (no ngrok, no manual start)

The middleware serves the web app **and** forwards SAP calls from one address.
Because the browser and middleware share an address, no tunnel is needed.

## Option A — Docker (simplest)
1. Install Docker on a server that can reach SAP (e.g. 10.150.1.21:8103).
2. `cp middleware/.env.example middleware/.env` and set `PROXY_SECRET`, `ALLOWED_ORIGINS` (the client URL), `ALLOWED_TARGET_HOSTS`.
3. `docker compose up -d --build` — restarts automatically after crashes/reboots.

## Option B — Node + PM2 (Windows or Linux)
1. Install Node.js 20. In project root: `npm install && npm run build`.
2. `cd middleware && npm install && cp .env.example .env` (edit as above, keep `STATIC_DIR=../dist`).
3. `npm i -g pm2 && pm2 start ecosystem.config.js && pm2 save && pm2 startup`
   (Windows: `npm i -g pm2-windows-startup && pm2-startup install`).
   Linux alternative: `sap-middleware.service` (systemd).

## In the app (API Settings → Middleware Configuration)
- Deployment Mode: Local
- Node.js Middleware URL: `/`  (same address as the app)
- Proxy Secret: same value as `PROXY_SECRET`
- Save. All SAP APIs now go through the always-on middleware.

## HTTPS / domain
Point the client domain (e.g. dam.client.com) to the server and put IIS, Nginx or
Caddy in front with a certificate, forwarding to `http://localhost:3009`.
Add that domain to `ALLOWED_ORIGINS`.

## Check
`curl http://localhost:3009/health` → `{ ok: true }`; `pm2 logs sap-middleware` for logs.
