# Item-scoped Causes, Tasks and Activities (SAP behavior)

## What changes for the user
In the Notification screen (Create, Edit, Display), the Items tab rows (Object Parts / Damage Parts) become selectable like SAP:
- Clicking a row highlights it (SAP orange) and makes it the **selected item**. The first item is selected by default when items exist.
- The Causes, Tasks and Activities tabs then show a **"For item N"** box at the top (Object part group/code/text, Damage group/code/text, Text — read-only), followed by only the rows linked to that item ("Causes for Item", "Tasks for Item", "Activities for Item").
- New rows added while an item is selected are linked to that item automatically.
- Rows not linked to any item (header-level tasks/activities, item number blank or 0000) still appear when no item is selected, so nothing is hidden permanently. A small "All items" option clears the selection.

## What stays the same
- Every row is still kept and sent to SAP exactly as today; filtering is display-only.
- Payload structure, numbering (ITEM_SORT_NO / TASK_SORT_NO / ACT_SORT_NO), F4 lookups, task Release/Complete, validations and API selection are unchanged.

## Technical details
- Link key: row `ITEM_SORT_NO` (fallback `QLFDPOS`) compared, zero-padded to 4, against the item's display number (`ITEM_SORT_NO`/`QLFDPOS`, fallback position). For Activities, respect the existing legacy rule in `sapNotificationChange.ts` (own serial vs parent item).
- Add a pure helper `src/lib/notificationItemScope.ts`: `itemKeyOf(item, index)`, `rowBelongsToItem(row, key, section)`, `filterRowsForItem(rows, key, section)` returning `{row, originalIndex}` so edits/deletes still target the original array index.
- `CreateNotification.tsx`: `selectedItemKey` state; reset when the notification loads; set ITEM_SORT_NO on new Cause/Task/Activity rows from the selected item; apply filter in the existing row rendering at ~line 1279 (displayed rows already use `originalIndex`).
- `NotificationWorkspace.tsx`: render the "For item" summary box above Causes/Tasks/Activities tables; row click/highlight on the Items tables.
- Tests: `notificationItemScope.test.ts` covering item 1 showing only its tasks (sample: item 1 → tasks 1 and 4), unlinked rows, and original index preservation.
