# Operations tab: show SAP's Confirmation Number

## What is happening
The Confirmation Number column on the Operations tab (Display and Change) reads only the SAP reply names `RUECK` and `CONF_NO`. It shows "0" in your screenshot. Two causes are possible, and I haven't confirmed which:
1. SAP sends the number under a different name (for example `CONFIRMATION_NUMBER`, `CONF_NUMBER` or `CONFIRMATION`), so the column falls back to an empty or zero value.
2. SAP really sends `RUECK` as 0 for that operation. This happens when the order is not released yet, because SAP assigns confirmation numbers on release.

## Fix
1. Check the real Work Order detail reply for the order you opened, and find the key that holds the confirmation number.
2. Add that key, plus the common alternatives `CONFIRMATION_NUMBER`, `CONF_NUMBER` and `CONFIRMATION`, after the existing `RUECK` / `CONF_NO` names.
3. Show a blank box instead of "0" when SAP's value is zero or empty.
4. Keep the column read-only. Nothing sent to SAP on Save changes.

## Technical details
- File: `src/components/work-orders/workOrderOperationColumns.ts`. The column aliases go from `['RUECK','CONF_NO']` to `['RUECK','CONF_NO','CONFIRMATION_NUMBER','CONF_NUMBER','CONFIRMATION']`. Existing names stay first.
- Zero or blank values are treated as empty for display only.
- Add a small test that maps a sample reply row to the column value.
- No change to `sapWorkOrderChange.ts` / `sapWorkOrderCreate.ts`. The `RUECK` key in the Change payload stays as it is.

If you can share the SAP reply for this order's operations, I'll use the exact key from it.

## Also: Additional Data > Organization (order 210000000253)
The codes show (Company Code 3116, Controlling Area 1000, Cost Center, Profit Center, Object Class OC). The description boxes next to them are empty, Process Group shows 0, and Main Plant is empty.
- Compare these boxes with the real SAP reply for the order. Where SAP sends text under a name the app doesn't read yet, add that name after the existing names.
- If SAP sends the descriptions blank, the boxes will stay blank. There is no text to show, and I will tell you which ones.
- Show a blank box instead of "0" for Process Group when SAP sends zero or nothing.
- Display only. Nothing sent to SAP changes.
