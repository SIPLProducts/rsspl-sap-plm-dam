# Create Order Confirmation: dynamic user ID

## Goal
Send `ZUSER_ID` from the currently signed-in SAP user in the Create Order Confirmation request shown in your screenshot, without changing other confirmation fields or existing SAP behavior.

## Confirmed current behavior
- The screenshot shows the single-confirmation request with `AUFNRD` and a blank top-level `ZUSER_ID`.
- The single-confirmation normalizer currently keeps only its predefined confirmation fields; `ZUSER_ID` is not in that list, so it is dropped.
- The confirmation screen and API Settings use the shared single-confirmation sender. Mass confirmation uses a separate request path.
- The existing SAP session exposes the signed-in user ID.

## Changes
1. Include `ZUSER_ID` in the single-confirmation payload and populate it dynamically from the current SAP session, overriding blank or stale template/draft values. For a configured request wrapper, place it alongside the existing confirmation fields inside that wrapper.
2. Enforce the current user again in the shared submission helper so both screen Save and API Settings Send Request behave consistently. If no valid SAP user exists, stop before sending and show a SAP sign-in message; never use connection credentials as a fallback.
3. Keep this value out of editable confirmation fields. Preserve other values, date and number conversions, validation, response handling, and existing SAP connection/token behavior. Keep payload preparation errors inside the screen's existing error handling.
4. Leave Mass Create, Fetch, Display, Actual Data and Cancel requests unchanged. No database changes or QAS configuration queries are required.

## Verification
- Add focused tests for the dynamic user, stale/template overrides, wrapped requests, changing users between submissions, and missing-session blocking.
- Check that unrelated confirmation fields remain unchanged and mass/action requests retain their existing shapes.
- Exercise the screen and API Settings with controlled requests, and check the latest application validation results. Do not create a real SAP confirmation as a test.

## Technical details
Use the existing `getSapSession()` identity source, `sapOrderConfirmation.ts` payload builder/shared sender, and current API Settings path. Keep the UI-only field filter separate from the outgoing payload so `ZUSER_ID` is sent but not editable.

## Completion boundary
Report controlled checks separately from live SAP acceptance. Publishing and deployment to QAS are not part of this change.
