# Show SAP Task Status on Edit and Display Notification

## What SAP sends
Your Postman reply shows each task row as camel-case keys: `taskSortNo`, `taskCodegrp`, `taskCode`, `taskCodeText`, `taskStatus` (e.g. `"TSCO"`), inside a `task` array.

## What the app does today (checked)
- The Edit/Display screen copies the `task` array from the SAP reply as-is.
- The Task Status box reads the row through a lookup that ignores case and underscores, so `taskStatus` should already match `TASK_STATUS`.
- So the mapping looks right on paper, which means the empty box most likely comes from somewhere else. The cause is not yet confirmed.

## Steps
1. **Confirm the cause first.** Open notification 130000000002 (and 110000000560) in Edit and Display through your middleware, capture the task rows the screen actually receives, and check which path fills them: the quick preview from the list row, or the full detail refresh. Likely suspects:
   - the quick preview uses a list row whose tasks lack `taskStatus`, and the detail refresh doesn't replace them;
   - the Task Status column comes from a different key than the one the box reads, so a second, empty column shows;
   - the status arrives nested or blank on one of the two paths.
2. **Fix only that path**, display-only: make the Task Status box show SAP's own `taskStatus` value (e.g. `TSCO`) exactly as returned. No hardcoded statuses, no translation table.
3. **Leave everything else unchanged**: what's sent to SAP on Save, Release Task / Complete Task, checkboxes, and other tabs.
4. **Add a check** using the exact row shape from your screenshot, confirming `TSCO` appears in the Task Status box on Edit and Display.

## Technical details
- Files: `src/lib/notificationTaskStatus.ts` (status lookup), task hydration around `liveArray('TASK')` in `src/pages/CreateNotification.tsx`.
- Verification via Playwright against the live middleware; if the tunnel is offline I'll say so and verify with the captured response shape only.
