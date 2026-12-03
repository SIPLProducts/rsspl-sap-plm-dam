# Fix "Network Error: Failed to fetch" on rsspldam.siplproducts.com

## Cause (confirmed)
- The previous fix is live. The site now calls your ngrok middleware directly, and the middleware is up (its health check answers OK).
- When I restored direct calls, I added one extra request header, `ngrok-skip-browser-warning`. Your middleware only accepts `content-type`, `x-proxy-secret` and `authorization`. The browser checks this before every call, sees the extra header isn't allowed, and blocks the request. That's the "Failed to fetch" error, and it's why Plants and Notifications don't load.

## Fix
- Remove that extra header, so direct calls send exactly the headers they sent before the gateway change: `Content-Type` and `x-proxy-secret`.
- Nothing else changes: SAP requests, payloads, CSRF handling, and the setup for your own servers.
- No middleware or server change is needed.

## Technical details
- `src/lib/sapConfig.ts` `sapGatewayHeaders`: delete the `ngrok-skip-browser-warning` line.
- Add a test assertion that direct-mode headers are only `Content-Type` + `x-proxy-secret`. Run the middleware tests.
- After you publish, I'll check it live by fetching the site's new script.
