# Remove Mark Successful button from the Tasks popup

## Current state (verified)
- The button appears only in the Tasks popup of the Notifications list screen (`src/pages/Notifications.tsx` ~line 690): the `NotificationActionToolbar` is rendered there with `actionKeys={['TASK_SUCCESS']}`, so "Mark Successful" is its only button.
- `TASK_SUCCESS` has no transport anywhere in the codebase — it was deliberately left unconnected (toolbar shows "This action is not connected yet").
- The Edit screen's Tasks tab never renders it (covered by an existing test asserting absence).
- The toolbar also displays the "Selected Task" panel (selected number, clear button) — that is existing functionality to preserve.

## Change (presentation-only)
1. `src/pages/Notifications.tsx`: change the popup toolbar call to `actionKeys={[]}` so no task action buttons render in the popup, while the "Selected Task" panel, task checkbox list, and selection behavior stay exactly as they are.
2. Leave `NotificationActionToolbar.tsx` untouched (its `TASK_SUCCESS` definition is kept so no other behavior or tests change; no screen renders it after this edit).

## Not touched
- Task viewing, checkbox selection, pagination, Display screen, Edit screen buttons, all API transports and payloads.

## Verification
- Run the test suite (`bunx vitest run`).
- Controlled browser check of the Notifications list: open the Tasks popup, confirm "Mark Successful" is gone, "Selected Task" panel and task list still work, no console errors.
- No SAP writes.
