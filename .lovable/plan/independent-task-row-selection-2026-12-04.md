# Independent task row selection

## Problem (confirmed from the code)
Ticking a task row stores its Task Sort Number. In your screenshot all three tasks have Task Sort Number 1, so ticking one marks every row with 1 as ticked. This started when tasks sharing a number became selectable.

## What changes
- Each task row in Notification Change > Items > Tasks is ticked on its own; other rows stay as they are.
- Select all still ticks every selectable row.
- "Selected task" and Release Task / Complete Task use the Task Sort Numbers of the ticked rows, each number sent once (SAP's task action only takes the task number, so with shared numbers SAP decides which task it acts on).

## Unchanged
- Task payloads, CSRF, success checks, messages, Save and the other tabs.

## Technical details
- `src/pages/CreateNotification.tsx`: keep a separate row-selection set (by row position) for the checkboxes; derive `selectedTasks` (unique task numbers) from it, so the existing action guards and toolbar keep working. Clear row selection when tasks reload or rows change, as today's clean-up effect does.
- Add a test: three rows sharing number 1, ticking row 2 selects only row 2 and yields task number "1" once.
