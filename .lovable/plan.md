# Rejected target host 10.150.150.156:8001 — where it comes from

## Verified findings

- No file in this repo contains `10.150.150.156`, `svis`, or `grn_miro` (full-text search over the project, excluding `node_modules`: zero matches).
- The backend config tables contain no such host either:
  - `sap_systems` has exactly one row: DEV, `http://10.150.1.23:8001`, client 300, active.
  - Every `sap_api_configs` row points to either the DAM host `10.150.1.23:8001` or the unused placeholder `https://sap-server:8000` (Notifications/Work Orders demo entries). None references `10.150.150.156`.
- Your own log lines confirm this app's traffic: three successful `GET /dam/func_location/funloc?sap-client=300` calls (200, ~2.8 KB). The single `10.150.150.156:8001` rejection at 10:20:03 has no matching app request.

Conclusion: this app is not the source. Another client (the SViS application or a leftover process/deployment) is posting to your ngrok `/proxy` URL with your `PROXY_SECRET`. The `ALLOWED_TARGET_HOSTS` allowlist is already doing its job — it blocked that foreign request. The log line is a security block, not an app error.

## What the plan does

1. **Prove isolation from the app side (no functional change)**
   - Keep `ALLOWED_TARGET_HOSTS=10.150.1.23:8001` so any non-DAM target stays blocked.
   - Make the middleware log the caller's `Origin`, `Referer` and client IP on a rejected target, so the next occurrence names the offending client instead of only the host. Logging only; the existing 403 behaviour is unchanged.

2. **Stop the foreign client reaching your tunnel**
   - Rotate `PROXY_SECRET` in your local `middleware/.env` to a new long random value and set the same value in API Settings → Middleware Configuration → Proxy Secret. The other application keeps the old secret and will then fail at the 401 check before it ever reaches the target-host stage.
   - Recommended: use a DAM-dedicated ngrok URL (reserved domain) so the SViS client cannot follow you.

3. **Clean up unused placeholder API rows (optional, non-breaking)**
   - The `https://sap-server:8000` rows are demo placeholders and are unrelated to this issue. If you want a tidy console, they can be set to `Inactive` — no screen currently calls them for live SAP data. This step only runs if you approve it.

4. **Verification**
   - Open Functional Locations and confirm exactly one proxy request per load, targeting `10.150.1.23:8001` only.
   - Watch the middleware log: after the secret rotation, foreign traffic should appear as `Rejected request: invalid x-proxy-secret` (or disappear), never as a target-host rejection.

## Technical notes

- Files touched: `middleware/server.js` (extra diagnostic fields in the reject log), `middleware/README.md` and `middleware/.env.example` (secret-rotation and dedicated-tunnel guidance). A refreshed downloadable ZIP will be produced.
- No app routes, API configs, or SAP call logic change.
- Note on the first log line at 10:13:56: `ETIMEDOUT` to `10.150.1.23:8001` on the first attempt followed by success — that is SAP/network warm-up, not a config problem. If it recurs, raising the endpoint timeout in Middleware Configuration is the fix.

Simple explanation: **your app never asks for `10.150.150.156`. A different application is using your ngrok URL and secret; the middleware already blocked it. Changing the proxy secret (and using a DAM-only tunnel) removes that noise for good.**
