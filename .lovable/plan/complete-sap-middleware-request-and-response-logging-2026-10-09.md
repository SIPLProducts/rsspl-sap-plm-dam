# Complete SAP middleware request and response logging

## Confirmed findings
- The uploaded `server.js` matches the repository's logging implementation: request payloads, SAP response bodies and generated error bodies are logged only when `VERBOSE=true`.
- The example configuration sets `VERBOSE=false`. The supplied server log contains only URL/status summaries, consistent with full capture being disabled; the running server's actual environment has not been inspected.
- CSRF handshakes currently print only a summary, even in verbose mode. Several early rejection paths return errors without full response capture.
- The supplied POST log shows a CSRF fetch timeout followed by a SAP HTTP 200 response containing 188 bytes. Without that response body, notification creation cannot be confirmed from this log.

## Requested changes
1. **Enable full capture by default.** Default to full logging when `VERBOSE` is unset; retain `VERBOSE=false` as an explicit opt-out. Update the example setting and print the effective logging mode at startup. Explain that an existing server explicitly set to false must change to `VERBOSE=true` and restart.
2. **Capture each call completely.** Log the actual forwarded request payload and SAP response, including nested arrays, empty or absent bodies, response status and elapsed time. Add a per-request identifier so concurrent calls and their CSRF handshakes can be matched reliably.
3. **Cover errors and handshakes.** Capture CSRF request/response details, SAP error responses, timeout/network failures, and middleware validation/authentication rejections. Clearly distinguish an unavailable SAP response from a middleware-generated error; do not imply that an HTTP 200 proves SAP business success.
4. **Keep credentials private.** Redact credential-like fields in headers and nested bodies, including API keys, tokens, passwords and cookies. Protect URL credentials/query secrets and credential patterns in plain-text/XML error responses. Preserve all non-secret business fields without application-level truncation. Log redacted copies only, never mutate forwarded payloads or responses.
5. **Verify and document.** Test default capture, explicit opt-out, successful reads/writes, CSRF success/failure, SAP errors, middleware rejections, large nested responses and redaction. Provide server restart instructions and a warning about production business-data access and log retention.

## Technical scope and safeguards
- Limit changes to `middleware/server.js`, middleware configuration documentation/example, middleware tests, and project guidance.
- Keep `server.js` self-contained; do not introduce missing local helper dependencies.
- Preserve the `/proxy` response contract, request bodies for every method including GET, HTTP status behavior, headers returned to callers, authentication, CORS, host allowlist, CSRF flow, timeout values, redirects and TLS behavior.
- Logging must not break forwarding if formatting fails. No retries, new SAP writes, endpoint hardcoding, frontend changes, database changes or migrations.
- Validate with controlled route-level tests and mocked SAP responses. Actual production log capture requires installing the updated middleware and restarting it on your server; no real SAP creation will be replayed for testing.

## Acceptance criteria
With full capture enabled, every SAP call has matching request and response/error records, complete non-secret payload data, and clearly labeled CSRF details. Forwarded requests and returned responses remain unchanged. Explicitly disabling capture restores concise logs.