# Capture middleware request and response data

## Confirmed cause

The middleware currently logs only the method and SAP URL for every call. It logs the SAP response body only when `VERBOSE=true`, truncates that output, and never logs the forwarded request payload. The forwarding response envelope itself already carries the SAP response body back to the app.

## Changes

1. Add reusable, safe body-formatting and capture helpers to the middleware.
   - Preserve objects, arrays, strings, empty payloads, and GET payloads without changing what is sent to SAP.
   - Keep authorization, cookies, proxy secrets, and passwords redacted.
2. When verbose capture is enabled, log a clearly labeled request record containing method, URL, sanitized headers, and the complete forwarded payload.
3. Log a clearly labeled response record containing SAP status, sanitized headers, and the complete SAP response body.
4. Capture middleware failures in the same response format so SAP error payloads remain visible and continue reaching the screen unchanged.
5. Keep normal non-verbose logging concise and retain the existing URL, authentication, CSRF, target allowlist, timeout, and proxy response behavior.
6. Update the middleware setup guidance so the capture setting and restart requirement are explicit.

## Verification

- Add regression tests for POST/PUT and GET bodies, empty bodies, response bodies, and sensitive-header redaction.
- Run the focused middleware tests and the existing application test suite.
- Verify a representative request shows both labeled payload and response entries while the API result returned to the screen is unchanged.

## Technical details

No SAP URL, credentials, payload values, or response fields will be hardcoded. Capture will remain controlled by middleware configuration so production logging can be disabled when detailed business data should not be written to console logs.
