# Fix Task Release / Task Complete targeting the wrong task

Note: the screenshot is the **Change Notification → Tasks** table (opened from the Work Orders/Notifications menu).

## What is going wrong (confirmed in code)
The Tasks table lets you tick rows one by one, but when you press Release Task or Complete Task, the screen throws away the Item number of the ticked row and keeps only the Task number (e.g. "1"). It then looks up the **first** row with that Task number to get the Item number.

In your screenshot both rows have Task Sort Number 1 (Item 1 = TSCO completed, Item 2 = TSRL released). You ticked Item 2, but the screen sent Item 1 / Task 1, so SAP replied "Task is already completed". Ticking both rows would also send only one request.

## Fix
- Identify each selected task by **Item number + Task number** together, from the exact row you ticked.
- Release/Complete sends `TASKS: [{ ITEM_SORT_NO, TASK_SORT_NO }]` for that exact row (payload shape unchanged).
- Ticking several rows sends one request per ticked row, even when they share a Task number.
- After SAP confirms, the task list is re-read from SAP so each row shows its own status; other rows keep theirs. The tick stays on the same Item+Task row.
- Saved-task checks (must be saved, unchanged, verified against SAP) use the same Item+Task identity.

## Unchanged
Payload format, padded QMNUM, API selection, CSRF, SAP success checks, messages, Postpone/Deletion actions, Notification Display task viewer behaviour.

## Technical details
- `src/lib/notificationTaskSelection.ts`: add a `taskKey(item, task)` identity (zero-stripped) and helpers returning selected `{item, task}` pairs from ticked row indexes, de-duplicated by the pair.
- `src/pages/CreateNotification.tsx`: `runSelectedTaskAction`/`runTaskAction` take the pair; row lookup, `taskExistsOnce`, `currentSelectedTasks` and post-refresh selection pruning use the pair. Release/Complete builders already accept the item number.
- Tests: two rows sharing Task 1 on Items 1 and 2 — ticking only Item 2 sends ITEM_SORT_NO 2; ticking both sends two requests.
- Resolves codebase note #1 (shared saved-task identity).
