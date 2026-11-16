# Fix Task checkboxes on Edit Notification

## What we know
- The Select checkboxes (row and "select all") only appear in Edit mode, Tasks tab.
- A checkbox is locked when any safety guard is on: the notification is still loading or saving, an action is running, the screen hasn't finished re-checking the notification with SAP, the task rows differ from what SAP returned, or the row's task number can't be matched exactly once in both the screen rows and SAP's verified task list.
- Your screenshot shows all checkboxes and "Select" greyed out (blocked cursor) for notification 110000000637, with no "Save task changes" note — so the most likely blockers are the SAP re-check or the task-number match. The exact cause is not yet confirmed.

## Steps
1. **Reproduce (read-only).** Open Edit for 110000000637 in the preview with live SAP reads (no Release/Complete/Save sent). Record which guard is locking the boxes and what task numbers SAP returns (e.g. `0001` vs `1`, missing or differently named task number key, rows nested differently than the verified list).
2. **Fix only that guard's mismatch** — for example, matching task numbers the same way in both lists, or reading SAP's verified task list from the same rows the screen shows — so saved tasks can be ticked and unticked, and "select all" works.
3. **Keep every safety rule:** unsaved/changed task rows still block selection, Release/Complete still send only verified saved task numbers, Display mode stays locked, no payload or API changes.
4. **Test:** add a small test for the found mismatch (box becomes selectable and deselectable; dirty rows still blocked), run existing Notification task tests, and re-check the preview by ticking/unticking boxes without running any action.

## Technical notes
- Code: `src/pages/CreateNotification.tsx` (`taskActionsDisabled`, `taskExistsOnce`, `collectTasks`, `verifiedTasks`, `verifiedEditNumber`), `notificationTaskSortNumber` in `src/lib/sapNotificationTaskComplete.ts`.
