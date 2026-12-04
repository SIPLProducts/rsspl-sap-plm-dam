# Task Complete: send TASKS array with Item and Task Sort Numbers

## What changes
Completing a task on the Change Notification screen will send SAP:

```text
{
  "ACTION": "TASK_COMPLETE",
  "QMNUM": "110000000706",
  "TASKS": [ { "ITEM_SORT_NO": "1", "TASK_SORT_NO": "1" } ]
}
```

- Item Sort Number and Task Sort Number come from the selected task row, the same way Task Release now works.
- Several selected tasks are still completed one at a time. A row without an Item Sort Number shows a message and sends nothing.
- Popup, messages, refresh and all other actions stay unchanged.

## Technical details
- `src/lib/sapNotificationTaskComplete.ts`: payload builder and `callCompleteNotificationTask` take `itemSortNumber`; return `TASKS: [{ ITEM_SORT_NO, TASK_SORT_NO }]`; success check reads the task number from `TASKS[0]` and accepts an array reply (first row), still requiring SAP's affirmative STATUS.
- `CreateNotification.tsx` `runTaskAction`: pass the already-resolved `itemSortNumber` to the complete call too.
- Update Task Complete tests with the exact payload above and a missing-item case.
