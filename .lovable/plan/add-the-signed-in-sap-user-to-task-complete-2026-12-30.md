# Add the signed-in SAP user to Task_Complete

## Technical details

### Current implementation
- `src/lib/sapNotificationTaskComplete.ts` builds `{ ACTION: 'TASK_COMPLETE', QMNUM, TASKS: [{ ITEM_SORT_NO, TASK_SORT_NO }] }`, fetches a CSRF token, then sends one PUT.
- The supplied API Settings screenshot places `ZUSER_ID` between `QMNUM` and `TASKS`.
- `src/test/notificationMappedRows.test.ts` and `src/test/sapActionMessageOnly.test.ts` also exercise this helper and will need test-only session/user setup.

### Implementation
1. In `src/lib/sapNotificationTaskComplete.ts`, use `getSapSession()` to read and trim the current SAP user's `user` value. Require a nonblank user before the CSRF request; if unavailable, stop with a sign-in message and send no request. Never use a template value, connection username, demo role or editable screen value as a fallback.
2. Extend `buildNotificationTaskCompletePayload` with the user ID and add top-level `ZUSER_ID` between `QMNUM` and `TASKS`. Preserve `ACTION`, zero-padded `QMNUM`, the single `TASKS` row, `ITEM_SORT_NO`, `TASK_SORT_NO`, API selection, CSRF handling, response validation/messages, task refresh and single-write/no-replay behavior. Keep `callCompleteNotificationTask`'s existing caller arguments unchanged.
3. Leave Task Release and every other Notification action unchanged. Do not edit API Settings templates or add UI controls.

## Verification
- Update `src/test/sapNotificationTaskComplete.test.ts` for the exact new payload, including `ZUSER_ID`, and add checks that the user changes per request from the current SAP session.
- Add missing, blank, malformed and non-string session cases with a configured connection username, proving Task_Complete stops before any proxy request and never uses that fallback.
- Update the Task_Complete call in `src/test/notificationMappedRows.test.ts` to supply a test user while retaining its task/item mapping assertion.
- Add a test SAP session in `src/test/sapActionMessageOnly.test.ts` without changing its exact SAP-message assertion.
- Run the focused Task_Complete, mapping and message tests, then check the build result. No live SAP request or QAS deployment is part of this change.
