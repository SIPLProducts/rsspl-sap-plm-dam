# Add the signed-in SAP user to Task Release

## Technical details

### Current implementation
- `src/lib/sapNotificationTaskRelease.ts` builds `{ ACTION: 'TASK_RELEASE', QMNUM, TASKS: [{ ITEM_SORT_NO, TASK_SORT_NO }] }`, fetches a CSRF token, then sends one PUT.
- `src/pages/CreateNotification.tsx` supplies the selected live notification, task and item identifiers; its call signature and UI do not need to change.
- `getSapSession()` in `src/lib/sapLogin.ts` provides the currently signed-in SAP user's `user` value.

### Implementation
1. In `src/lib/sapNotificationTaskRelease.ts`, read and trim the current SAP session user. Require a nonblank user before the CSRF request; if unavailable, stop with a sign-in message and send no request. Never use a template value, connection username, demo role or editable screen value as a fallback.
2. Extend `buildNotificationTaskReleasePayload` with the user ID and add top-level `ZUSER_ID` to the existing payload. Preserve `ACTION`, zero-padded `QMNUM`, the single `TASKS` row, `ITEM_SORT_NO`, `TASK_SORT_NO`, API selection, CSRF handling, response validation/messages, task refresh and single-write/no-replay behavior.
3. Leave Task Complete and every other Notification action unchanged. Do not edit API Settings templates or add UI controls.

## Verification
- Update `src/test/sapNotificationTaskRelease.test.ts` for the exact new payload, including `ZUSER_ID`, and add checks that the user changes per request from the current SAP session.
- Add missing, blank, malformed and non-string session cases with a configured connection username, proving Task Release stops before any proxy request and never uses that fallback.
- Update the Task Release portion of `src/test/notificationMappedRows.test.ts` to supply a test user while retaining its task/item mapping assertion; leave Task Complete expectations unchanged.
- Run the focused Task Release and mapping tests, then check the build result. No live SAP request or QAS deployment is part of this change.
