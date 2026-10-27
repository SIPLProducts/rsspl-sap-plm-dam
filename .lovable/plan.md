# Fix "Failed to fetch" in API Settings Test (CALCULATE_DOWNTIME)

## What the investigation found

| | Postman | App Test |
|---|---|---|
| URL | `http://10.150.1.21:8103/dam/notification/notification?sap-client=300` (direct to SAP) | Browser -> connection server (ngrok) `/proxy` -> SAP base URL + same path |
| Method / body | POST, same JSON | POST, same JSON (body sent unchanged; no special handling for this card) |
| Auth | Basic Auth typed in Postman | Card has no username/password, so it inherits them from the active SAP System |
| Result | 200, `STATUS: TRUE` | "Failed to fetch" after 14 ms |

- "Failed to fetch" in 14 ms means the browser never reached the connection server — the request did not get to SAP at all, so payload and SAP auth are not the cause of this error.
- Checked from here just now: the saved connection server address responds, allows the published site, accepts the secret, and forwards to SAP `10.150.1.21:8103` (SAP replies). So the saved settings are correct now.
- Most likely cause: the browser used an older cached connection server address (the address was changed in settings at 05:33; the Test page reads a cached copy and refreshes it in the background without waiting), or the ngrok tunnel was briefly offline at the moment of testing. The app hides which one, because it only shows "Failed to fetch".

## Fix (Test API only; no change to other integrations or business logic)

1. Before sending a test, wait for the latest Middleware settings and SAP System to load from the backend, so the Test always uses the current connection server address and secret.
2. Replace the bare "Failed to fetch" with a clear message: the connection server address that was tried, and that it could not be reached (tunnel offline / address changed / blocked). No secrets shown.
3. Add the same timeout to the general Test path that other calls already use, and show a readable message when the connection server returns non-JSON (e.g. an ngrok offline page) instead of crashing.
4. Show a warning before sending if the card has no credentials and the active SAP System has none either (SAP would answer 401, as seen in the check).

## Technical details
- `src/pages/SapIntegration.tsx` `handleTest`: `await fetchMiddlewareSettings()` + `fetchSapSystems()` before `resolveConfig`; wrap the generic `fetch(proxyUrl)` with AbortController timeout, `res.text()` then safe JSON parse, and a `TypeError` catch that reports `proxyUrl` origin.
- Specialized callers (`callCreateNotification`, etc.) untouched.
- Add a small test for the new error-message helper.

## After the fix
Open the card, press Send Request. If it still fails, the message will name the exact address tried, which tells us whether to restart the ngrok tunnel or update the Middleware address.
