# Fix Notification creation and SAP response handling

## Confirmed findings
- The screenshot shows a generic creation-success message without a notification number. It does not prove a record was created in SAP.
- The current Create screen accepts HTTP success with an empty body, generates its own success message, and can choose the highest notification number from the GET list. That number could belong to someone else's notification.
- The saved active Create template contains `QMNUM: ""` and additional display/response keys. The current Create guard rejects any template containing `QMNUM`, even when blank. This configuration/code mismatch can prevent the POST entirely.
- The Create flow automatically retries some failed POSTs up to three times. A timeout after SAP commits could create duplicates.
- The captured request available for review is a list response, not evidence of the failing creation POST. The exact SAP-side failure remains unconfirmed.

## Planned changes
1. **Trace the actual failing request**
   - Check the current active Create configuration, resolved SAP host, middleware address, method, request body, CSRF/session handling, SAP HTTP status, and returned body.
   - Compare the browser request with the middleware's safely redacted capture. Distinguish a blocked submission, connection failure, SAP rejection, empty response, and a successful creation followed by a list-loading failure.
   - Verify the deployed screen uses the same configuration and behavior as the preview; do not assume they match.

2. **Correct Create configuration and payload validation**
   - Use the active Create POST configuration only; never fall back to a technical-object or F4 POST merely because it shares the URL.
   - Resolve the blank `QMNUM` mismatch against the working SAP Create contract. If blank is permitted, allow it without treating the request as Change; otherwise correct only the incompatible Create-template keys after confirming the contract.
   - Preserve configured casing, wrappers, nested rows, hidden fields, and metadata. Overlay actual user/API values without adding sample business values.
   - Verify configured date/time aliases, blank-time handling, and complete row submission. Fix only demonstrated mismatches.

3. **Require real SAP creation evidence**
   - Parse supported SAP object/array responses and middleware envelopes consistently, using the inner SAP status rather than outer HTTP 200 alone.
   - Require an affirmative SAP creation result and a returned notification number before showing confirmed success or navigating as a newly created record.
   - Remove the highest-number recovery and generic-success fallback. Empty, malformed, unrelated FETCH, or ambiguous responses must never be presented as confirmed creation.
   - Display SAP's actual message and notification number. Retain entered values on rejection or uncertainty, and show a clear error or unconfirmed outcome.
   - Read the exact returned number back through the configured SAP GET flow. Show only live SAP record values; distinguish delayed list visibility from an unsuccessful POST.

4. **Make failures safe and actionable**
   - Stop automatic Create POST replay after uncertain network/server outcomes unless SAP-supported idempotency is confirmed. Keep the Save button disabled while the request is pending.
   - Verify CSRF token/cookie continuity and avoid duplicate handshakes where unnecessary. Surface handshake failures appropriately without assuming every DAM endpoint requires identical behavior.
   - Add bounded browser waiting and distinguish middleware, timeout, SAP HTTP, business, and response-parsing errors.
   - Preserve the existing middleware response envelope and security checks. Change shared request handling only when demonstrated necessary, with regression coverage for other modules.
   - Keep credentials and complete business payloads out of normal browser logs; retain redacted verbose middleware capture for diagnosis.

## Verification
- Add focused tests for the saved-template guard mismatch, configured payload preservation, blank/date/time handling, supported success responses, SAP rejection, empty/malformed replies, inner SAP failures, unrelated lookup responses, and no duplicate Create replay.
- Browser-check successful and failed submissions with controlled replies, including form-value retention, exact SAP message/number display, and live-record readback behavior.
- Re-run Notification Create/Change, Damage/Cause/Task F4, configuration, and middleware regression tests; check preview errors.
- Perform one controlled live SAP creation using agreed valid input, then read that exact notification back in the UI. Do not send sample production writes or repeated POSTs to investigate.
- If the private SAP connection cannot be reached, explicitly report live creation as unverified and identify the access or middleware evidence needed. Controlled-response tests are not proof of SAP creation.

## Scope
No unrelated fields, F4 behavior, Notification Change behavior, layouts, or other SAP modules will be changed. No backend reset, broad configuration cleanup, or unreviewed migrations.

## Technical details
Primary changes: `src/pages/CreateNotification.tsx`, `src/lib/sapNotificationCreate.ts`, focused tests, and the Create-specific list handoff in `src/pages/Notifications.tsx`. Inspect `src/lib/sapConfig.ts` and `middleware/server.js`; modify shared behavior only for a confirmed defect. Record the task and architectural decisions during implementation.