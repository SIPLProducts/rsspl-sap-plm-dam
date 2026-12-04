# Fix Maintenance Activity fetch returning the app page

## Root cause
When you pick an Order Type, the new Maintenance Activity fetch sends its request without first filling in your SAP system and middleware settings. With no middleware address, the request goes to the app's own website instead of SAP, so it gets the app's HTML page back. That is the text in the red message on your screen.

My last change caused the same problem in the lookup that opens an existing Work Order. That also gets fixed here.

## Fix
- Fill in the active SAP system and middleware settings before sending both requests, the same way every other SAP call in the app does.
- If the reply is a web page instead of SAP data, show a short message saying the middleware/SAP address could not be reached, not raw HTML.
- Nothing else changes: same request `{ "WORD_TYPE": "ZM06" }`, same Maintenance Activity behavior, same Save payload.

## Checks
- Test: the chosen config comes back with the middleware URL/host filled in.
- Build check, plus a click-through in the preview to confirm the request goes to the middleware, not the app.

## Technical details
- `src/lib/sapWorkOrderOrderTypeActivity.ts` and `getWorkOrderLookupConfig` in `src/lib/sapWorkOrderLookup.ts`: wrap the selected config with `resolveConfig()` (as `findActiveConfig` does).
- `callProxyWithGetRawBody`: detect HTML replies and throw a short plain message.
