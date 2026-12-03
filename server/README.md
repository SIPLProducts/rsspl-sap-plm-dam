# DAM server-side SAP gateway

Browser → DAM app server (`server/app-server.mjs`, same origin) → DAM middleware `http://127.0.0.1:<port>` → SAP

| Env | Middleware URL (API Settings) |
|-----|------------------------------|
| DEV | http://127.0.0.1:3009 |
| QAS | http://127.0.0.1:3011 |
| PRD | http://127.0.0.1:3013 |

Endpoints: `POST /api/sap/proxy` (unchanged middleware envelope), `GET /api/sap/health`.
The gateway adds `x-proxy-secret` and, when the backend is reachable with the service key, the active SAP system's credentials.

Run per environment: `cp server/.env.example server/.env`, edit, then `node server/app-server.mjs`
(systemd: `ExecStart=/usr/bin/node /opt/.../server/app-server.mjs`). Point the environment's Nginx `location /` (or just `/api/sap/`) to `http://127.0.0.1:<APP_PORT>`.
The `sap-login` backend function runs in its own container; set its `SAP_MIDDLEWARE_URL` secret to an address it can reach (e.g. `http://host.docker.internal:3013`).
