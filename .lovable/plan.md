# Fix: "Use the internal address http://127.0.0.1:<port>" warning, and SAP calls failing in the Lovable preview

## Why it happens
- The latest middleware change (PR Hub pattern) sends every SAP call through a small server on the DAM machine (`/api/sap/proxy`). That server accepts only an internal address such as `http://127.0.0.1:3009`.
- The saved Middleware URL is the ngrok tunnel `https://curfew-thinning-shadow.ngrok-free.dev`. That tunnel is the only way the Lovable preview and the Lovable-hosted app can reach your local middleware.
- The Lovable preview and published Lovable site have no DAM server behind them, and the preview cannot read the proxy secret server-side. So the tunnel URL gets rejected, the red warning appears, and SAP calls fail there.
- On your own Ubuntu servers (Production/Quality), the internal address remains the right setup.

- Your second screenshot shows the same root cause. The app asked `/api/sap/proxy` for notifications, but this site has no DAM server, so it got back the web page itself (`<!doctype ...`) instead of SAP data. That's the "Unexpected token '<' ... is not valid JSON" error, and it affects every SAP screen on that site.
- The third screenshot shows the same error on `rsspldam.siplproducts.com`. That address is served by Lovable hosting, which has no DAM server, so it needs the direct-tunnel fallback below.

## Fix: use the server gateway where it exists, otherwise the direct tunnel as before
- **Own servers (Prod/Quality with the DAM app server running):** nothing changes. Calls go Browser -> DAM server -> `http://127.0.0.1:<port>` -> SAP.
- **Lovable preview and Lovable-hosted app (no DAM server):** the app calls the saved Middleware URL (the ngrok tunnel) directly with the proxy secret, exactly as it did before the gateway change.
- The red warning shows only when the DAM server is present and the URL is not internal. In the preview, an ngrok URL gets a neutral note: "Direct tunnel mode (no DAM server detected)".
- "Check middleware health" uses the same rule.
- SAP requests, payloads, CSRF handling and responses stay exactly the same.

## Technical details
- `src/lib/sapConfig.ts`:
  - Add `detectSapGateway()`. It calls `GET /api/sap/health?probe=1` once per session. The gateway is "present" only when the reply is JSON with `gateway: true`; Vite's SPA fallback returns HTML, so it counts as absent.
  - `resolveProxyEndpoint` / `sapGatewayHeaders` return `/api/sap/proxy` + Bearer token when present. Otherwise they return `{middlewareUrl}/proxy` + `x-proxy-secret` (the previous transport).
- `server/sapGateway.mjs`: health replies include `gateway: true`; `probe=1` answers without contacting the middleware.
- `vite.config.ts`: mount the dev gateway only when `SUPABASE_SERVICE_ROLE_KEY` or `MIDDLEWARE_URL` is set. Otherwise the Lovable preview uses direct tunnel mode instead of a gateway that has no secret.
- `src/lib/sapWorkOrderLookup.ts`, `src/pages/SapIntegration.tsx`, `src/lib/middlewareHealth.ts`: use the same resolver.
- `src/components/sap/MiddlewareTab.tsx`: show the warning only in gateway mode; show the tunnel-mode note otherwise.
- Update `src/test/middlewareGateway.test.ts` (gateway present -> `/api/sap/proxy`, absent -> tunnel URL with secret) and the AGENTS.md rule. In the preview, check that health and a Work Order list load through the ngrok URL.
