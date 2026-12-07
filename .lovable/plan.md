# Make Tasks radio buttons visible

## Cause
The Tasks table's radio buttons still carry the old checkbox style class. That style removes the browser's native look (`appearance: none`) and draws nothing in its place, so the radios are invisible (only a faint box shows on the selected row).

## Fix
- In `src/pages/CreateNotification.tsx`, give the row radio its own class `notification-task-radio` instead of `notification-task-checkbox`.
- In `src/styles/notification-workspace.css`, add a scoped rule for `.notification-task-radio`: native radio appearance, 1rem size, round, emerald `accent-color` (primary token), pointer cursor, vertically centered in the Select cell; disabled rows show dimmed.
- Leave the existing checkbox rule untouched for any other users of it.

## Unchanged
Single selection, Release Task / Complete Task targets (Item + Task), validations, SAP requests.

## Check
Open Change Notification Tasks in the browser with stubbed data, confirm each row shows a visible round radio, clicking selects only that row, and screenshot it.
