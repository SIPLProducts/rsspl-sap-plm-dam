# Items tab: remove Object Part Code column, move Item Text into its place

## Goal
On the Notification screen's Items tab (Items – Object Parts & Damage Codes table), remove the **Object Part Code (OTEIL)** column from view and move the **Item Text (FETXT)** column into that position.

## New column order
```text
Before: Item | Item Text | Object Part Grp | Object Part Code | Object Part Code Text | Damage Grp | Damage Code | Damage Code Text | (remove)
After:  Item | Object Part Grp | Item Text | Object Part Code Text | Damage Grp | Damage Code | Damage Code Text | (remove)
```

## Changes (presentation only, `src/pages/CreateNotification.tsx` ~lines 1410-1439)
- Delete the `Object Part Code (OTEIL)` header cell and its body cell (the `renderItemSelector('OBJECT_PART', ..., 'code')` cell).
- Move the `Item Text (FETXT)` header and input cell to sit directly after `Object Part Grp (OTGRP)`.
- Adjust the empty-state `colSpan` from 9 to 8.

## What stays untouched
- The OTEIL value itself: it remains in each item's data and is still sent in the Create/Change payloads exactly as before (it is still set automatically when an Object Part group/code is chosen via F4). Only the visible column is removed — no payload, validation, F4, or sorting logic changes.
- Object Part Code Text column, Damage columns, Causes/Tasks/Activities tabs, and all other screens.

## Verification
- Run the existing test suite (expect all green) and confirm the build is clean.
- Controlled browser check (sample data only, no live SAP writes): Items tab shows the new column order on both Create and Edit, Item Text is editable in its new position, Add/remove item still works, and saved payloads still contain OTEIL.
