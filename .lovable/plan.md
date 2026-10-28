# Fix "Invalid or missing x-proxy-secret" on Get Notifications

## Why only this API fails
Your middleware answered (401 comes from it, not SAP), so the tunnel is fine. It turned this request away because the password sent with it doesn't match `PROXY_SECRET` in your middleware's `.env`.

Each API card can have its own **Connection Mode Password** (Credentials tab). If it's filled in, it's used **instead of** the shared Middleware Proxy Secret. The APIs that work have that box empty, so they use the correct shared secret. "Get Notifications" most likely still has an old password saved there.

## Quick fix (no code change)
1. Open Get Notifications, then the **Credentials** tab.
2. Clear **Connection Mode Password**, or set it to the same value as `PROXY_SECRET`.
3. Click **Save**, then **Send Request**.

## Optional app improvement (if approved)
- In Test API → Request details, show where the proxy password came from ("this card" or "Middleware settings"). The password itself stays hidden.
- When the reply is "Invalid or missing x-proxy-secret", say: "Middleware rejected the proxy password. This card overrides the Middleware secret; clear it in Credentials or make it match."
- Display and messages only. What gets sent and other APIs stay the same.

## Technical details
- `resolveConfig` in `src/lib/sapConfig.ts`: `connectionModePassword: pick(cfg.connectionModePassword, mw.proxySecret)`, so the card's value wins.
- The change goes in the Test API panel in `src/pages/SapIntegration.tsx` and `src/lib/sapTestError.ts`, with one test for the new message.
