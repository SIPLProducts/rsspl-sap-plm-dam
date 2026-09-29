# Fix Work Order Change API 403

## Goal
Make the Work Order **Save** action reproduce the successful Postman PUT request without changing the SAP API, form behavior, dynamic configuration, or unrelated features.

## Confirmed current state
- The active Change Work Order configuration targets `/dam/workorder/order?sap-client=300` with method `PUT`.
- Its configured request is the same flat 41-field JSON array shape shown in Postman.
- The web app inherits the active SAP system host and Basic Auth credentials, then sends the request through the configured middleware.
- The middleware performs an automatic CSRF GET/session-cookie exchange before forwarding PUT requests; the screen currently receives HTTP 403 before a successful SAP business response is available.

## Implementation
1. Capture and classify the complete 403 response at the middleware boundary to determine whether it comes from target-host validation, Basic Auth, or the automatic CSRF exchange.
2. Compare the final forwarded request against Postman: resolved URL and query string, `PUT`, JSON array body, content headers, Basic Auth, and any CSRF token/session cookie added by middleware.
3. Correct only the confirmed mismatch in the shared request path. Preserve configuration-driven host, credentials, proxy secret, payload key casing, all 41 configured fields, and array structure; add no hardcoded SAP values.
4. Keep SAP response handling dynamic for the existing `MSGTXT`, `NUMBER`, and `STATUS` rows, while surfacing the actual SAP/proxy error message instead of only a generic status when a request fails.

## Verification
- Add regression coverage proving the configured Work Order update sends the exact URL, PUT method, headers/auth envelope, and complete JSON array body.
- Verify the edit screen loads the live Work Order, saves through the configured middleware, accepts the SAP 200 success response, shows its message, and returns to the Work Order list.
- Run the Work Order tests, full test suite, type checks, and preview build check.

## Technical constraint
No API setting, SAP endpoint, static credential, payload value, or unrelated Work Order behavior will be changed. Any middleware adjustment will remain configuration-driven and limited to reproducing the working Postman request safely.
