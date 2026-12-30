# Add the signed-in SAP user to Reset Deletion Flag

## Current implementation
- `src/lib/sapNotificationResetDeletionFlag.ts` builds a top-level request containing only `ACTION=RESET_DELETE_FLAG` and the zero-padded `QMNUM`.
- Notification Actions and Change Notification both call this helper; it performs the CSRF handshake, sends one PUT, validates the SAP result, and refreshes data after confirmed success.
- The supplied API Settings template already contains a blank `ZUSER_ID`, but the helper does not currently populate it.

## Changes
1. Read the currently signed-in SAP user from the existing SAP session and add its trimmed ID as top-level `ZUSER_ID` in the Reset Deletion Flag payload.
2. Stop before the CSRF request with a clear SAP sign-in message when no valid signed-in user ID exists.
3. Leave API selection, `ACTION`, `QMNUM` formatting, CSRF handling, the single-write/no-replay rule, response validation, messages, refresh behavior, callers, UI, and every other Notification action unchanged.
4. Do not use a template sample, connection username, demo role, or editable screen value as a fallback user ID.

## Technical details
- Update `buildNotificationResetDeletionFlagPayload` to require the user ID and return `{ ACTION, QMNUM, ZUSER_ID }`.
- Have `callResetNotificationDeletionFlag` obtain the session user through the existing `getSapSession()` pattern before building the body.
- Extend `src/test/sapNotificationResetDeletionFlag.test.ts` with exact-payload, trimming, per-request user-change, and missing/blank/malformed-session coverage; invalid sessions must produce no SAP request.
- Run the focused Reset Deletion Flag tests and inspect the build result. Do not perform a live SAP write or deploy to QAS.
