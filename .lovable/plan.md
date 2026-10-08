# Fix Notification Display and audit the Notification workspace

## Goal
Restore live Notification table loading and correct confirmed regressions across the SAP-style tabs without changing existing SAP contracts or unrelated functionality.

## Findings confirmed from the current code
- Notification Display uses the shared request helper with a frontend deadline; the API Settings GET test uses a separate request path without that deadline.
- Display adds `X-CSRF-Token: Fetch` to GET requests; the API Settings GET test does not. This is another request difference to test, not yet a proven cause.
- Display can select “Display Notification” ahead of “Get Notifications”; API Settings tests the endpoint currently being edited. Whether production has competing configurations remains unverified.
- API Settings calculates elapsed time before awaiting the response, making its displayed duration inaccurate.
- The shared timeout error mentions an uncertain write even for a read request.
- Release, Complete, and the additional SAP status actions are intentionally disabled and have no connected handlers in the displayed toolbar.
- The workspace uses a limited field-alias list. The supplied screenshot shows multiple malfunction date/time fields; their actual bindings must be checked before consolidating any presentation.

The exact production timeout cause is not established. Do not fix it by blindly increasing timeouts, removing all safeguards, or changing SAP payloads.

## Implementation
### 1. Reproduce and identify the Display regression
- Run the Notification list and the working Get Notifications test using the same saved active SAP configuration.
- Compare endpoint selection, resolved URL, method, headers, optional body, configured timeout, actual elapsed time, middleware status, and response shape. Keep credentials out of captured evidence.
- Inspect middleware evidence to distinguish browser cancellation from a middleware or SAP timeout.
- If production connectivity is unavailable, reproduce the request-path differences with controlled responses and explicitly leave live verification unconfirmed.

### 2. Apply the smallest confirmed request fix
- Ensure the Notification list selects the intended saved list endpoint, respecting the active SAP system and retaining valid legacy configuration support.
- Align Notification GET testing and Display request handling where the comparison confirms a difference matters; preserve existing CSRF handling for writes and other modules.
- Keep bodyless GET requests bodyless. Forward a configured GET body only when the active endpoint explicitly requires it; do not invent one.
- Keep bounded, configuration-driven waiting, with sufficient transport allowance established from evidence rather than an arbitrary timeout increase.
- Correct read timeout wording while retaining uncertain-write warnings and single-submission protection for Create/Change.
- Measure API test duration after the response completes.
- Preserve dynamic response columns, nested array View dialogs, normalized filters/charts, pagination, refresh, and edit navigation.

### 3. Audit and correct tab/field regressions
- Check all eight tabs and the nested Items/Causes views, including value retention when navigating between them.
- Inspect malfunction start/end dates and times, duration, and dynamic field aliases. Present verified equivalent bindings consistently without deleting configured keys or merging distinct SAP fields.
- Keep every existing field accessible and API/user driven. Unmapped reference fields remain read-only; do not invent request bindings.
- Verify Equipment/Functional Location Enter lookup, QR autofill, all five F4 selectors, dependent codes/text, row addition/deletion, and stale-response protection.
- Preserve authoritative form state, existing validations, complete Create/CHANGE templates, casing, hidden values, and nested metadata.

### 4. Preserve action safety
- Keep Save, Cancel, Scan QR, navigation, and supported row/lookup controls functional.
- Release, Complete, and unsupported status actions remain visible and disabled with accessible explanations until verified action contracts are supplied.
- If existing configured action APIs are discovered, review their method, payload, response, and permission requirements before proposing activation. Never substitute Save or simulate SAP status changes.

## Verification
- Add regression tests for GET request parity, endpoint selection, slow responses/timeouts, response unwrapping, accurate timing, and read-versus-write errors.
- Test nested and flat SAP responses, dynamic columns, array dialogs, filters, charts, and list-to-edit hydration.
- Browser-check Create and Change across all tabs; compare outgoing bodies against baseline expectations and verify configured hidden values remain intact.
- Verify confirmed creation requires the exact SAP notification number, failures retain entered values, and uncertain writes are not replayed.
- Run Notification regressions and relevant shared-request tests; inspect the preview build/runtime signals.
- Verify live readback when the configured SAP connection is reachable. Perform a real SAP write only with agreed valid input and authorization; otherwise report that check as blocked.

## Scope and technical approach
- Limit changes to Notification presentation/integration, targeted shared request handling, API test timing, and regression tests.
- Reuse existing design-system controls and payload builders; no database migrations, backend reset, fabricated values, or unrelated module changes.
- Record the confirmed root cause and distinguish controlled-response verification from live SAP verification.