# Fix Work Order GET Integration

## Confirmed cause
Postman sends `GET /dam/workorder/order?sap-client=300` with the JSON body `{ "order": "210000000018" }` and receives the Work Order.

The web app builds that same GET payload, URL, configured Basic Auth headers, and proxy credentials. However, the middleware currently forwards request data only for POST/PUT/PATCH/DELETE calls. It sets the outgoing GET data to `undefined`, so SAP receives no `order` value and returns an empty result.

## Changes
1. Update the existing SAP middleware to forward a configured request body for GET calls when one is supplied, while leaving bodyless GET APIs unchanged.
2. Keep the Work Order lookup driven by the active API, SAP System, and Middleware settings—no hardcoded URL, order number, credentials, headers, or response fields.
3. Preserve the current request contract:
   - URL: configured `/dam/workorder/order?sap-client=300`
   - SAP method: `GET`
   - Payload: `{ "order": <entered order> }`
   - Headers/authentication: inherited configured JSON headers and Basic Auth through the authenticated proxy
4. Harden proxy response parsing so malformed or unexpected proxy responses produce the actual integration error instead of being reported as “SAP returned no data.”
5. Add regression coverage proving:
   - GET requests with bodies reach SAP unchanged.
   - Existing bodyless GET endpoints remain bodyless.
   - Work Order lookup uses the entered order without fallback values.
   - Direct and wrapped successful SAP responses remain dynamically displayed.
6. Verify the Work Orders “Get from SAP” flow with order `210000000018`, then run focused tests and confirm the preview build is healthy.

## Scope
Only the shared proxy forwarding behavior required for configured GET bodies and Work Order lookup error handling will change. Existing list, create, change, filters, charts, and unrelated SAP integrations will remain unchanged.
