# Fix: Work Order Ftech test sends no order number to SAP

## What the middleware log shows
- The API Settings test for `GET /dam/workorder/order` reached the middleware with **no body** (`INCOMING PROXY REQUEST BODY: [no body]`), so SAP received no order number and replied `"Data is not available"`.
- Postman sends `{ "order": "210000000295" }` in the body, so SAP returns the order.
- Credentials, client 300, host and headers are the same as Postman. Only the missing body differs.

## Root cause
API Settings only attaches the Request Body to a GET when it recognises the API as the Work Order lookup. Two checks decide that:
- the address must contain `analytics/workorder/order`. Your address is `/dam/workorder/order`, so this check fails.
- the name must contain "fetch", "get", "lookup", "display" or "detail". Your API is named "Work Order **Ftech**", so this check fails too.

Because neither check matches, the test treats it as a plain GET and drops the body.

## Fix (API Settings test only)
1. Recognise the Work Order lookup by its address, with any prefix (`/dam/workorder/order`, `/analytics/workorder/order`). The name no longer decides it, so the "Ftech" spelling doesn't matter. Create and Change Work Order APIs stay excluded, as they are today.
2. Once recognised, the test uses the same lookup sender as the Edit/Display screens. That sender passes `{ "order": "<number>" }` exactly as Postman does.
3. Leave every other API alone: payloads, writes, the CSRF handling, Notification reads and the middleware all stay as they are.
4. Add a small test: an API at `/dam/workorder/order` named "Work Order Ftech" counts as the Work Order lookup, and "Create/Change Work Order" APIs do not.

## Things for you to note
- Your screenshot tests order **210000000015**, but Postman uses **210000000295**. Please retest with 295 so the results can be compared.
- You are still running the old middleware: the log has no `BODY FORWARDED` line. Please install `sap-middleware-v2.zip` and restart it.
- The same log shows a separate request to a GRN/MIRO report on a different SAP server (`10.150.150.156:8001`). The middleware rejected it for a wrong proxy secret, and that server is not on its allowed list. It doesn't come from these Work Order screens and is outside this fix.
- After the fix, publish, open Work Order Ftech, then press Test → Send Request with order 210000000295.

## Technical details
- `src/pages/SapIntegration.tsx`: `isWorkOrderLookupConfig` gets a pattern for `/workorder/order` (without a `/change` or `/create` suffix) in the endpoint, while keeping the current create/change/update name exclusion.
- Export the matcher, or move it into `src/lib/sapWorkOrderLookup.ts`, so a vitest can import it. The new test sits next to `sapGetBodyHeaders.test.ts`.
