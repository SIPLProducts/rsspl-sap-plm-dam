# Add the signed-in user to Notification Postpone

## Current behavior
- `buildPostponeNotificationPayload` creates the top-level Postpone request with `ACTION=POSTPONE` and the zero-padded `QMNUM`; it does not include `ZUSER_ID`.
- `callPostponeNotification` builds that payload, performs the existing CSRF handshake and sends one PUT. Its API selection, SAP response validation, messages and no-replay behavior are covered by focused tests.
- The Notifications action toolbar and Change Notification action flow both call the same Postpone helper. The supplied API Settings screenshot shows the intended top-level `ZUSER_ID` key.

## Changes
1. Add a trimmed, top-level `ZUSER_ID` to the Notification Postpone payload. Preserve `ACTION=POSTPONE`, the zero-padded `QMNUM` and existing notification-number validation.
2. Resolve the user ID from the current signed-in SAP session at the time of each Postpone request, following the established Notification Release and Complete pattern. Do not use a saved template value, connection username, demo role, hardcoded ID or editable screen value.
3. If the SAP session is missing, malformed or has no non-blank string user ID, stop before the CSRF request and ask the user to sign in with an SAP account. Do not send or retry Postpone.
4. Keep both existing Postpone callers on the shared helper without adding user fields to the UI. Leave API selection, CSRF handling, the single PUT, SAP response validation/messages, refresh behavior, Task Complete and every other Notification action unchanged.
5. Make no API Settings, database, backend, styling or QAS deployment changes.

## Technical details
- Update `src/lib/sapNotificationPostpone.ts` only for the session lookup and the additional payload key; keep the existing request and response flow intact.
- Extend `src/test/sapNotificationPostpone.test.ts` with signed-in session fixtures and exact payload assertions, without changing unrelated action contracts.

## Verification
- Prove the built payload contains exactly `ACTION`, `QMNUM` and `ZUSER_ID`, including unchanged notification padding.
- Prove two consecutive Postpone calls use their respective current SAP session users.
- Prove missing, blank, malformed and non-string SAP sessions cause no SAP request and no connection-user fallback.
- Keep the existing CSRF, affirmative-response, mismatch, failed-write/no-replay and API-selection checks passing with the added user ID.
- Run the focused Notification Postpone and relevant shared Notification action tests, then review the build result. No live SAP write is needed for verification.
