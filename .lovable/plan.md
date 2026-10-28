# Multi-select task rows (Edit Notification → Tasks)

## What changes
- The round selector in the Tasks table's "Select" column becomes a square checkbox on every row.
- Users can tick several task rows at once. A header checkbox selects or clears all selectable rows.
- "Selected Task" above the table lists every ticked task number.
- Release Task / Complete Task run on each ticked task in turn, using the same API, payload and confirmation as today (one SAP call per task, no payload changes). SAP's message for each task is shown in the result popup.

## What stays the same
- Same rules for which rows can be ticked (saved, verified, no unsaved task edits, not read-only).
- Same task API cards, request bodies, CSRF flow, and refresh after the action.
- Items, Causes, Activities, Create and Display screens are untouched.

## Technical details
- `CreateNotification.tsx`: `selectedTask: string | undefined` → `selectedTasks: string[]`; pruning effect drops IDs that are no longer verified; `currentTaskContext` and `runTaskAction` guards check membership instead of equality.
- Checkbox gets explicit square styling (`rounded-sm`) so it never renders as a radio.
- Toolbar receives the list; the release/complete handler loops sequentially over selected IDs through the existing `runTaskAction`, stopping on the first non-affirmative SAP result, then combines messages. Duplicate-API chooser is asked once and reused for the batch.
- Add a small test that two tasks can be selected and each produces its own existing single-task payload.
