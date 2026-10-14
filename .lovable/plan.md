# Move task actions to Notification Edit

## Scope
Move **Release Task** and **Complete Task** from the Notifications list’s Tasks popup to the **Tasks tab on Edit Notification**, above the task table. Keep Create Notification, notification-level actions, Add/remove, F4 lookups, Save, and other tabs unchanged. Leave the unconnected Mark Successful action unchanged; do not connect it.

## Confirmed current behavior
- Both task buttons currently run from the list’s Tasks popup through separate Task Release and Task Complete transports.
- Their requests use the selected notification number and the task’s real SAP sort number; the Edit table’s displayed sequential number is presentation-only.
- Edit already verifies the notification through a fresh read and protects user changes from delayed hydration.
- The shared action toolbar supplies confirmation, Release API selection, duplicate-submit protection, and dynamic message-only SweetAlert results.

## Changes
1. Add single-task selection to the Edit Tasks table, with a selected-row highlight. Place the two moved buttons beside a selected-task summary above the table, retaining the existing Add Task control.
2. Remove only these two buttons and their write handlers from the list popup. Keep task viewing and unrelated list functionality intact. Do not replace or connect Edit’s separate notification-level Release/Complete controls.
3. Reuse the existing confirmation and result presentation, showing the current notification and actual selected SAP task number. Preserve Task Release’s automatic single-API choice, explicit multiple-API choice, and submission-time revalidation. Retain Task Complete’s existing API selection behavior.
4. Enable actions only for a uniquely identifiable, freshly verified, saved SAP task. Newly added unsaved rows, missing/duplicate identifiers, removed rows, read-only users, failed verification, and pending Save/action requests must not send task writes. Unsaved task-table changes must be saved first; unrelated form edits remain preserved.
5. Clear or revalidate selection when the notification changes, a row is removed, or refreshed data no longer includes the task. Never use the displayed serial number or a newly generated Save-time number as the task action identifier.
6. After confirmed success, refresh through the existing configured read API and update verified task data/status without replacing unrelated unsaved form values or changing the active tab. Prevent a later Save from restoring stale task status. Report refresh failure separately from confirmed action success, with no automatic write replay.

## Unchanged API contracts
- Release Task: `{ "ACTION": "TASK_RELEASE", "QMNUM": "<selected notification padded to 12 digits>", "TASK_SORT_NO": "<selected live SAP task number>" }`.
- Complete Task: `{ "ACTION": "TASK_COMPLETE", "QMNUM": "<selected notification padded to 12 digits>", "TASK_SORT_NO": "<selected live SAP task number>" }`.
- Continue using configured endpoints, credentials, CSRF handshakes, and affirmative results matching the action, notification, and task. No hardcoded record values, changed saved configurations, Create/Change action builders, or new status-transition rules.

## Technical details
- Relocate task orchestration from `Notifications.tsx` to Edit in `CreateNotification.tsx`; reuse the existing task transport modules unchanged.
- Give `NotificationActionToolbar.tsx` narrowly scoped action visibility so Edit shows only the two requested task buttons and the list can retain its unconnected action without duplicate connected controls.
- Track the verified task baseline separately from editable rows, with synchronous selection/submission guards and notification-scoped refresh protection.
- Extend relevant Edit and toolbar tests; document the relocation and verified-task rule in architecture guidance and the roadmap during implementation.

## Verification
- Test selection across multiple tasks with real IDs different from displayed serials, unsaved additions/changes, removal, notification switching, failed reads, and read-only access.
- Verify both actions send exactly one unchanged PUT after CSRF, use their respective configured APIs, reject mismatched responses, preserve Release API choices, and show the exact returned message.
- Check cancellation sends no write; refresh failure remains a separate warning; unrelated edits survive refresh and subsequent Save retains refreshed task state.
- Inspect the Edit Tasks tab at wide and narrow widths and confirm the two buttons are absent from the list popup and Create screen.
- Run Notification regressions and inspect preview diagnostics. Use controlled responses for browser verification; do not perform live SAP writes.