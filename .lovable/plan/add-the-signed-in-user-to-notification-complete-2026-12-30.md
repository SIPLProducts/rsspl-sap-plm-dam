# Add the signed-in user to Notification Complete

## Current behavior
- `buildNotificationCompletePayload` creates the top-level Complete request with `ACTION`, `QMNUM`, `REFDATE` and `REFTIME`; it does not include `ZUSER_ID`.
- `callCompleteNotification` builds that payload, performs the existing CSRF handshake and sends one PUT. Its API selection, response validation, messages and no-replay behavior are already covered by focused tests.
- Notification Complete is called from the Notifications action toolbar and the existing Change Notification action flow; both use the same Complete helper.

## Changes
1. Add a trimmed, top-level `ZUSER_ID` to the Notification Complete payload. Preserve `ACTION=COMPLETE`, the zero-padded `QMNUM`, `REFDATE`, `REFTIME` and their existing validation.
2. Resolve the user ID from the current signed-in SAP session at the time of each Complete request, following the established Notification Release pattern. Do not use a saved template value, connection username, demo role, hardcoded ID or editable screen value.
3. If the SAP session is missing, malformed or has no non-blank string user ID, stop before the CSRF request and ask the user to sign in with an SAP account. Do not send or retry Complete.
4. Keep both existing Complete callers on the shared helper without adding user fields to the UI. Leave API selection, CSRF handling, the single PUT, SAP response validation/messages, refresh behavior, Task Complete and every other Notification action unchanged.
5. Make no API Settings, database, backend, styling or QAS deployment changes.

## Technical details
- Update `src/lib/sapNotificationComplete.ts` only for the session lookup and the additional payload key; keep the reference-date parameter and existing request/response flow intact.
- Extend `src/test/sapNotificationComplete.test.ts` with the signed-in session fixture and exact payload assertions, rather than changing unrelated action contracts.

## Verification
- Prove the built payload contains exactly the existing Complete fields plus `ZUSER_ID`, including unchanged reference date/time and notification padding.
- Prove two consecutive Complete calls use their respective current SAP session users.
- Prove missing, blank, malformed and non-string SAP sessions cause no SAP request and no connection-user fallback.
- Keep the existing CSRF, affirmative-response, mismatch, failed-write/no-replay and unsupported-method checks passing with the added user ID.
- Run the focused Notification Complete and shared Notification action tests, then review the build result. No live SAP write is needed for verification.
