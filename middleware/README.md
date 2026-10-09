# Local SAP Middleware

A tiny Node.js proxy you run **inside your network** so the web app can reach SAP.
The app never talks to SAP directly — it posts to this middleware, which forwards
the call to whatever SAP host is configured in **API Settings**.

```text
Browser (app)  ──HTTPS──▶  ngrok  ──▶  middleware (localhost:3009)  ──▶  SAP (10.x.x.x:8000)
                 x-proxy-secret               Basic Auth + CSRF handled here
```

Nothing about SAP is hardcoded here. Host, IP, port, client, username and password
all come from the app's API Settings, which is why one middleware can serve
several SAP systems (DEV / QAS / PRD) and why switching systems needs no code change.

---

## 1. Install

Requires Node.js 18+.

```bash
cd middleware
npm install
cp .env.example .env
```

Edit `.env`:

| Variable | Meaning |
| --- | --- |
| `PORT` | Local port (default `3009`) |
| `PROXY_SECRET` | Long random string. Must match **Connection Mode Password** in API Settings |
| `ALLOWED_ORIGINS` | Comma-separated app origins allowed to call the proxy (`*` for testing only) |
| `ALLOWED_TARGET_HOSTS` | Optional comma-separated SAP `host:port` allowlist, e.g. `10.150.1.23:8001` |
| `SAP_INSECURE_TLS` | `true` if SAP uses a self-signed / internal-CA certificate |
| `VERBOSE` | Full capture defaults to enabled when unset; `true` enables it, `false` explicitly disables it. Credentials are redacted, business data is visible |

Generate a secret:

```bash
# macOS / Linux
openssl rand -hex 32
# Windows PowerShell
[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
```

## 2. Run

```bash
npm start
# SAP middleware listening on http://localhost:3009
```

Verify locally:

```bash
curl http://localhost:3009/health
```

Full capture is enabled by default. **Existing installations with `VERBOSE=false`
must change it to `VERBOSE=true`** in their middleware `.env` and restart the middleware.
An inherited process/service variable can take precedence over `.env`; confirm the
startup line says `Full request/response capture: ENABLED`.

Each proxy call gets a matching identifier and elapsed time, with `INCOMING PROXY
REQUEST`, `SAP REQUEST PAYLOAD`, `SAP RESPONSE`, `CSRF REQUEST` / `CSRF RESPONSE`,
and labeled transport or middleware errors. Bodies are not truncated by this code;
`[no body]` means no payload/response was available, not an empty SAP result.
An HTTP 200 log does not prove SAP business success: inspect the response body.
Timeouts without an SAP response are explicitly distinguished from SAP rejections.

Restart according to how the middleware runs:

```bash
# Direct execution: stop the existing process, then
npm start
# PM2: update the service environment too if it sets VERBOSE
pm2 restart sap-middleware --update-env
# systemd (if installed with the service name below)
sudo systemctl restart sap-middleware
```

Only replace the middleware code; do not overwrite your existing secrets/configuration
with `.env.example`. The frontend and database need no changes for this logging fix.

**Production log safety:** full captures include business data. Restrict console/log
access, set retention and log rotation in your process manager, and avoid public log
endpoints. Terminal history or external log collectors may have their own limits.
Set `VERBOSE=false` and restart when full capture is not appropriate. Authorization,
cookies, token/password/secret/API-key fields and common plaintext/XML credential
patterns are redacted in log copies only; forwarding and returned SAP bodies are unchanged.

## 3. Expose with ngrok

```bash
ngrok http 3009
```

Copy the HTTPS forwarding URL, e.g. `https://abc123.ngrok-free.app`, and check it:

```bash
curl https://abc123.ngrok-free.app/health
```

> Free ngrok URLs change on every restart. Reserve a static domain
> (`ngrok http --domain=yourname.ngrok-free.app 3009`) so you don't have to
> re-enter the URL in API Settings each time.

## 4. Point the app at it (API Settings)

In the app: **SAP Integration → API Settings → edit each configuration**.

| Field | Value |
| --- | --- |
| SAP System | `DEV` / `QAS` / `PRD` — the environment this config targets |
| Base URL | SAP host/IP + port, e.g. `http://10.20.30.40:8000` |
| Endpoint Path | `/sap/opu/odata/sap/ZPM_SRV/NotificationSet` |
| Method | `GET` / `POST` / `PUT` / `PATCH` |
| Auth Type | `Basic Auth` |
| Username / Password | SAP user for that system |
| SAP Client | e.g. `100` |
| Timeout | `30000` |
| Connection Mode | `Proxy Tunnel` |
| Connection Mode URL | your ngrok URL (the app appends `/proxy` automatically) |
| Connection Mode Password | the `PROXY_SECRET` from `.env` |
| Status | `Active` |

Use **Test Connection** on the config to confirm the round trip.

### Switching SAP systems

Keep one set of configurations per environment, tagged with **SAP System**, then
use the **Active SAP System** selector at the top of API Settings. All app screens
immediately resolve their endpoints against the selected system. No rebuild, no
code change. Changing an SAP IP is simply editing **Base URL** on that system's
configs.

## 5. Keeping it running

**PM2 (Linux/Windows):**

```bash
npm i -g pm2
pm2 start server.js --name sap-middleware
pm2 save
pm2 startup
```

**Windows service:** use [nssm](https://nssm.cc/) — `nssm install SapMiddleware "C:\Program Files\nodejs\node.exe" "C:\path\to\middleware\server.js"`.

**systemd (Ubuntu):** `/etc/systemd/system/sap-middleware.service`

```ini
[Unit]
Description=SAP Local Middleware
After=network.target

[Service]
WorkingDirectory=/opt/sap-middleware
ExecStart=/usr/bin/node server.js
Restart=always
EnvironmentFile=/opt/sap-middleware/.env

[Install]
WantedBy=multi-user.target
```

## 6. API contract

```http
POST /proxy
x-proxy-secret: <PROXY_SECRET>
content-type: application/json

{ "url": "http://10.20.30.40:8000/sap/opu/odata/...", "method": "GET",
  "headers": { "Authorization": "Basic ...", "Accept": "application/json" },
  "timeout": 30000, "body": { } }
```

Response is always HTTP 200 with the SAP outcome inside:

```json
{ "status": 200, "headers": { }, "body": "<raw SAP response as string>" }
```

`GET /health` returns service status.

For `POST` / `PUT` / `PATCH` the middleware first performs an
`X-CSRF-Token: Fetch` GET against the same URL and replays the returned token
plus session cookie on the write call — SAP requires both to come from one session.

## 7. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `401 Invalid or missing x-proxy-secret` | Connection Mode Password in API Settings ≠ `PROXY_SECRET` in `.env` |
| CORS error in browser console | Add the app origin to `ALLOWED_ORIGINS`, restart middleware |
| `403 SAP target host is not allowed` | Add the intended SAP `host:port` to `ALLOWED_TARGET_HOSTS`; keep unrelated systems excluded |
| `status: 504` / "SAP request timed out" | SAP unreachable from this machine, or raise Timeout in API Settings |
| `status: 502` / "Could not reach SAP" | Wrong Base URL / port, or firewall blocking the host |
| SAP responds `403 CSRF token validation failed` | The GET used for the token must hit the same service path; check the endpoint path and that the SAP user can read it |
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE` / self-signed cert | Set `SAP_INSECURE_TLS=true` (or install the internal CA on the machine) |
| ngrok URL stopped working | Free URLs rotate on restart — use a reserved domain, or update Connection Mode URL |

## 8. Security notes

- Always expose the middleware over **HTTPS** (ngrok does this) and keep `PROXY_SECRET` long and private.
- Restrict `ALLOWED_ORIGINS` to your real app origins in production.
- Give each application its own ngrok URL and `PROXY_SECRET`. Set `ALLOWED_TARGET_HOSTS` so a DAM middleware cannot forward another application's SAP requests.
- SAP credentials currently travel from the browser with each request; consider moving credential storage server-side if this middleware becomes permanent.

## 9. "Rejected request: target host is not allowed"

This line is a **security block, not an app error**. The DAM app only ever calls the SAP host
configured in API Settings (currently `10.150.1.23:8001`). If a different host appears —
for example `10.150.150.156:8001` (the SViS system) — another client is posting to your
`/proxy` URL with your `PROXY_SECRET`.

The middleware now logs the caller's `origin`, `referer`, user agent and IP with each such
rejection, so you can identify the foreign client.

To stop the noise for good:

1. Set a new long random `PROXY_SECRET` in `.env` and restart (`npm start`).
2. Paste the same value into **API Settings → Middleware Configuration → Proxy Secret** and save.
3. Preferably use a DAM-dedicated (reserved) ngrok domain so the other client cannot follow the URL.

After that the foreign traffic fails earlier with `401 Invalid or missing x-proxy-secret`,
or stops entirely. Keep `ALLOWED_TARGET_HOSTS=10.150.1.23:8001` as the second line of defence.
