# Fix "Order Type Fetch" test in API Settings

## What is wrong
"Order Type Fetch" uses the same SAP address as the Work Order detail lookup (GET `/dam/workorder/order`). API Settings recognizes that address and treats every request as a Work Order detail lookup: it throws away your Request Body and sends only `{ "order": "" }`. So SAP never receives `"WORD_TYPE": "ZM06"` and replies with an empty body, while Postman sends your body unchanged and gets `{ "MAINT_ACT": "003" }`.

URL, method (GET), client 300, headers and credentials are already the same as Postman; only the body is being replaced.

## Fix
- In API Settings Send Request, apply the Work Order detail rewrite only when the Request Body actually asks for an order (contains `order` / `ORDER` / `AUFNR`).
- Any other body on that address (such as `WORD_TYPE`) is sent to SAP exactly as typed, like Postman, and SAP's reply is shown as-is.
- The Work Order detail lookup, its body, and all other APIs and screens stay unchanged.

## Checks
- Small test: a `WORD_TYPE` body on `/workorder/order` is sent unchanged; an `order` body still goes through the detail lookup.
- Build check. A live SAP test is up to you: Send Request should return `MAINT_ACT: 003`.

## Technical details
- `src/pages/SapIntegration.tsx`: gate both `normalizeWorkOrderLookupPayload` and the `callWorkOrderLookup` branch on a new helper `isWorkOrderLookupBody(body)` (from `src/lib/sapWorkOrderLookup.ts`); otherwise fall through to the existing generic GET-with-body proxy path.
