# Middleware settings UI
- Health checks, dedicated DAM port presets and PR Hub reserved-port warnings live in `src/lib/middlewareHealth.ts` and `components/sap/middleware/`; they are display/helpers only and never change `resolveConfig` or the proxy transport.
