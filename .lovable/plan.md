# Fix: Task checkboxes not responding

## Cause
The Tasks checkboxes are locked until the Edit screen finishes re-checking the notification with SAP. On notification 110000000636 that check never finishes ("Checking tasks with SAP…"), so the checkboxes stay disabled and clicks do nothing.

## Fix (skip the locks on the checkboxes)
- The row checkboxes and "Select all" will always respond: users can tick and untick any task that has a Task Sort Number, without waiting for the SAP check.
- Remove the "Checking tasks with SAP…" and related lock notes under the task buttons.
- Selections are kept while the SAP check runs instead of being cleared.

## What stays the same
- Release Task / Complete Task still send only after SAP has confirmed the notification and there are no unsaved task edits, so ticking a box can never send anything to SAP by itself.
- APIs, payloads, success rules and all other screens are unchanged.

## Technical details
- `src/pages/CreateNotification.tsx`: drop `taskActionsDisabled` and the verified/duplicate checks from the checkbox `disabled` props (keep read-only mode and rows without an ID); stop the effect that filters `selectedTasks` against `verifiedTasks`; remove the status-note block.
- `runSelectedTaskAction` / toolbar `disabled` keep their current guards.
