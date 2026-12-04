# Task Release: send TASKS array with Item and Task Sort Numbers

## What changes
When you release a task on the Change Notification screen or the Notifications list task viewer, SAP will receive:

```text
{
  "ACTION": "TASK_RELEASE",
  "QMNUM": "110000000706",        (12-digit, as today)
  "TASKS": [
    { "ITEM_SORT_NO": "2", "TASK_SORT_NO": "1" }
  ]
}
```

- `ITEM_SORT_NO` comes from the selected task row's Item Sort Number (the column you already see), `TASK_SORT_NO` from its Task Sort Number.
- Each selected task keeps being released one at a time, as today, so one TASKS entry per request. Messages, confirmation popup, refresh and button rules stay the same.
- Task Complete and all other actions are untouched.

## Technical details
- `src/lib/sapNotificationTaskRelease.ts`: `buildNotificationTaskReleasePayload(number, taskSortNo, itemSortNo)` returns `{ ACTION, QMNUM, TASKS: [{ ITEM_SORT_NO, TASK_SORT_NO }] }` (values unpadded, validated as 1–4 digits). Item missing → error, nothing sent. Success check keeps STATUS/ACTION/notification number and matches the task number from either a top-level `taskSortNo` or the first reply row, so SAP's affirmative reply is still required.
- `CreateNotification.tsx` `runTaskAction` / Notifications task viewer: look up the selected verified task row by position and pass its item sort number; CSRF, PUT config selection and guards unchanged.
- Update `src/test/sapNotificationTaskRelease.test.ts` with the exact payload above and a missing-item case.
