# Middleware settings UI
- Health checks, dedicated DAM port presets and PR Hub reserved-port warnings live in `src/lib/middlewareHealth.ts` and `components/sap/middleware/`; they are display/helpers only and never change `resolveConfig` or the proxy transport.
- SAP calls go to the same-origin gateway `/api/proxy` (resolveProxyEndpoint → `/api/proxy/proxy`, health `/api/proxy/health`); blank or legacy ngrok/onrender URLs fall back to it, so the browser never targets an external tunnel. The web server maps /api/proxy to each environment's middleware port.
