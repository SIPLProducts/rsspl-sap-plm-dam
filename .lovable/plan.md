# Compact read-only Task Sort No

## Scope
Show Task Sort No as read-only `1` on every task row in Notification Create, Change, and Display. Treat this as display-only, matching the existing Cause Sort No approach, so underlying task numbers and SAP payloads remain unchanged.

## Changes
- Add a Task Sort No-specific display branch before the shared serial-number input. Render `1` without assigning it to task state.
- Match the compact Item Sort Number field width and alignment (4rem, centered, existing input height) with styling scoped only to Task Sort No.
- Leave Item Sort Number, other task fields, row addition/removal, lookups, validation, selection, Release Task, and Complete Task unchanged.

## Technical details
The shared Notification screen currently renders `TASK_SORT_NO` through its editable serial input. Create and Change independently fill task sort numbers for outgoing requests, and task selection/actions use saved task identities. Keep those paths intact; neither replace nor normalize underlying numbers as part of this visual change.

## Verification
- Add focused checks across Create, Change, and Display: multiple rows with blank or differing underlying task numbers all show read-only `1`.
- Verify the displayed field width matches Item Sort Number on desktop and narrow screens.
- Run relevant Notification mode, payload, and task action tests; check the latest build results.
- Confirm outgoing task numbers and action identities are preserved, with no changes to SAP mappings or request builders.

## Deployment
No QAS or Production deployment is included.
