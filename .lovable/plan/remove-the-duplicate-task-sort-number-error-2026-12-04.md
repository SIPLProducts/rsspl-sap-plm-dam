# Remove the duplicate Task Sort Number error

## What changes
- The red message "Task Sort Number 1 is used by more than one task..." in Notification Change > Items > Tasks is removed.
- Tasks that share a Task Sort Number can now be ticked like any other task; typing a number by hand in the Task Sort Number box keeps working as today.
- When ticked, Release Task / Complete Task send that task's number to SAP once (SAP's task action takes only the task number, so if two tasks share a number, SAP decides which one it acts on).

## Unchanged
- Other task messages (unsaved changes, still checking SAP, missing Task Sort Number, not found in SAP's latest reply).
- Save, Item/Cause/Activity tabs, task payloads, CSRF, success checks and result messages.

## Technical details
- `src/pages/CreateNotification.tsx`:
  - Replace `taskExistsOnce` in the task selection paths (row checkbox, Select all, selection clean-up effect, `runTaskAction` guard, post-refresh check) with a `taskExists` check (number present at least once in current and verified SAP tasks).
  - Delete the duplicate-number status line (~1377).
  - Select all collects unique task numbers so the same number is never sent twice.
- Add a small test that a task list with two rows sharing number 1 still allows selecting task 1 and yields it once.
