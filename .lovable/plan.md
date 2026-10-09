# Fix Notification creation confirmation

## Confirmed findings
- The screenshot shows the **creation-unconfirmed** warning, not a confirmed SAP rejection.
- The Create screen shows this warning after a successful HTTP response when the business-result parser cannot confirm both SAP success and a valid notification number.
- The parser matches field names case-insensitively but does not equate `notificationNumber` with `NOTIFICATION_NUMBER`. It can therefore miss a valid camelCase creation response unless its message matches the specific creation-message pattern.
- The parser examines only a top-level object or array; it does not unwrap nested business-result envelopes.
- The newly supplied API Settings screenshot shows HTTP 200 after 33,434 ms, `STATUS: TRUE`, a creation-success message and `NOTIFICATION_NUMBER`. This flat response matches the current parser's supported shape; camelCase or nested-envelope handling does not explain this successful example.
- The uploaded JSON is a CREATE request with nested Items, Cause, Task and Activity data and a blank QMNUM. Treat its values as comparison evidence, never application defaults.
- API Settings and the Create form both call `callCreateNotification`, but Settings supplies its test body while the form overlays entered values onto its loaded saved template. The original form screenshot uses different type, equipment and location values than the successful Settings test, so they are not equivalent submissions.
- The actual failing form POST response is still unavailable. Request/configuration differences and response recognition must be compared before assigning the production root cause; the successful test's duration alone does not prove a timeout.

## Changes
1. **Identify the actual mismatch.** First verify the supplied successful flat response is confirmed by the current parser. Compare the form's failing POST with the successful Settings test: saved versus edited configuration, resolved transport, complete body, SAP HTTP/business status, action and notification number. Check whether the form retains an older loaded template before changing selection behavior. Use existing response/middleware evidence; do not resubmit an uncertain creation merely to collect evidence. Correct only the demonstrated discrepancy, retaining any intentional SAP validation differences between the entered records.
2. **Correct Create-only response recognition.** Support the verified SAP field aliases, including camelCase and underscore variants, and explicitly supported response envelopes. Preserve existing flat-object, array and success-message compatibility. Avoid recursively treating item/task data as a creation result.
3. **Keep confirmation strict.** Require affirmative SAP business success and the exact nonzero notification number from the same result. Explicit failures take precedence. Reject lookup, Change and other non-Create action responses, conflicting results, malformed replies, and responses without a valid number. Never infer creation from HTTP 200 or existing list records.
4. **Make uncertainty diagnosable.** Keep entered values and show a persistent Create result with SAP's message, returned number when available, and a clear reason confirmation failed. Provide an on-demand, credential-redacted response view without logging or exposing authorization headers, cookies or tokens. Do not present an unconfirmed number as a successfully created record.
5. **Preserve existing behavior.** Leave configured POST templates, hidden fields, casing, nested metadata, dates/times, middleware CSRF handling, F4 selectors, Change, selected actions and Notification Display unchanged. Prevent overlapping submissions and never automatically replay a POST.

## Verification
- Add regression coverage for camelCase/underscore keys, booleans/string statuses, supported nested envelopes, legacy array/message responses, explicit failure alongside success, wrong actions, conflicting numbers, zero/missing numbers and malformed responses.
- Include the supplied uppercase flat success shape and complete uploaded request shape in controlled regression checks; assert the response is recognized and no sample values become defaults. Compare Settings and form requests with identical controlled input and configuration, and separately verify differing input produces the intended dynamic payload.
- Verify configured outgoing bodies remain unchanged and a save sends exactly one POST.
- Browser-check confirmed creation navigation to the exact number, SAP rejection, persistent unconfirmed results, value retention and all existing tabs/F4 selections using controlled responses.
- Run relevant regressions and check preview errors.
- Verify live SAP creation/readback only with reachable SAP and a user-approved valid test submission. Without the actual failing response or live connectivity, report the production cause and live verification as unconfirmed rather than claiming a permanent fix.

## Technical scope
Limit implementation to the Create response parser, Create result presentation, submission guard and focused tests. No endpoint or business-value hardcoding, migrations, backend resets, timeout changes or unrelated SAP workflow changes.