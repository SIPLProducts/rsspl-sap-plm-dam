# Add the signed-in user ID to Notification Release

## Current behavior
- `src/lib/sapNotificationPutInProcess.ts` builds the Notification Release (Put in Process) body as top-level `ACTION` and zero-padded `QMNUM`.
- `callPutNotificationInProcess` owns the CSRF handshake, single PUT, SAP response validation and result message; the Notifications screen and the existing Change Notification action path both call this shared helper.
- The signed-in SAP user ID is available through `getSapSession()?.user`, already used by the other Notification user-ID integrations.

## Changes
1. Update only the shared Notification Release payload path to read the current SAP user's ID, trim it, and add it as top-level `ZUSER_ID` alongside the existing `ACTION` and `QMNUM` values.
2. Resolve the user dynamically for each Release request. Do not use a template value, connection username, demo role, hardcoded ID, or editable screen field.
3. When no valid signed-in SAP user ID is available, stop before the Release PUT and ask the user to sign in with SAP; do not substitute another identity.
4. Preserve API selection, notification-number validation and padding, CSRF handling, the single-write/no-replay behavior, SAP response matching, messages, refreshes and all existing callers.
5. Leave Task Release (`TASK_RELEASE`), Complete, Postpone, deletion-flag actions and all other payload mappings unchanged.

## Verification
- Extend `src/test/sapNotificationPutInProcess.test.ts` to assert the exact Release body contains `ZUSER_ID` plus the unchanged `ACTION` and `QMNUM`, and that a changed SAP session supplies the changed user ID.
- Add coverage that missing, blank or malformed SAP session data prevents the Release PUT without sending a fallback user ID.
- Re-run the focused Notification Release tests, including API selection, CSRF failure, response mismatch and no-replay cases, then review the platform build result.
- Use mocked SAP responses only; do not perform a live SAP Release or deploy to QAS as part of this change.
