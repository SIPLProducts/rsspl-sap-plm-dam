# Fix API Settings Test for GET APIs with a Request Body

## What is wrong
In API Settings, "Send Request" only sends the Request Body for POST/PUT/PATCH (and a few special lookups). For a GET like "Fetch Equipment In Measuring Document" (`/dam/mes_document/doc`), the body `{ "point": { "equnr": "100000066" } }` is silently dropped. SAP receives an empty GET and replies with its blank Measuring Document row (MEASURINGPOINT "", DATE 0000-00-00...). Postman sends the body, so SAP returns the real measuring points (PSORT, PTTXT, MPTYP, POINT).

URL, sap-client, headers and auth are the same in both; only the missing body differs.

## Fix
- In the API Settings test, when a GET has a non-empty Request Body, validate it as JSON and send it unchanged (same as Postman). Invalid JSON shows the existing error message.
- GETs with an empty Request Body stay bodyless, so all other GET APIs behave exactly as today.
- Response is shown raw as SAP returns it (no remapping).

## Not changed
POST/PUT/PATCH flows, Notification/Work Order special handling, CSRF, middleware, saved configurations, and screens using these APIs.

## Technical details
- `src/pages/SapIntegration.tsx` `runTest`: extend the body attach condition to `method === 'GET' && testRequestBody.trim()`; the final fallback `callSapViaProxy` call already forwards GET bodies (middleware supports JSON GET bodies per AGENTS.md).
- Add a small test confirming a GET with a body forwards it and a GET without a body stays bodyless.
