# Fix "This notification could not be verified in SAP" on Save

## Root cause
The error is not from the update itself — no update is sent to SAP. When Edit opens, the app reads the notification back from SAP once. Saving is allowed only if that one read succeeded. If it timed out, failed, or the record was missing from the reply (for example a slow middleware), Save stays blocked for the rest of the session and only shows this message. You then have to reopen the screen and hope the read works.

## Fix
1. On Save, if the notification has not been confirmed yet, run the same SAP read again right then (one attempt, same request and timeout).
2. If the read now returns the notification, mark it confirmed and continue with the normal update. Your edits on screen are kept — the read does not overwrite them.
3. If the read still fails, keep blocking the update and show the real reason (timeout, not found, HTTP status) instead of the generic message.
4. Prevent double saves while the check is running.
5. The update request, payload, confirmation after save, task actions and all other screens stay unchanged.

## Verification
- Tests: first read fails, read on Save succeeds, then exactly one update is sent with the on-screen edits; read on Save fails, then no update is sent and the reason is shown; normal confirmed path unchanged.
- Run the full test suite and check Save in the browser with SAP calls intercepted (no live write).

## Technical details
- `src/pages/CreateNotification.tsx`: in the submit guard (around line 798), call `findSapNotificationRow(editNotifNumber, getConfig, true)` when `verifiedEditNumber.current !== editNotifNumber`; on success set `verifiedEditNumber.current` and `verifiedTasks.current` without calling `applySapRowToForm`; on failure toast `live.reason`.
- Extend `src/test/NotificationEditLoading.test.tsx`.
