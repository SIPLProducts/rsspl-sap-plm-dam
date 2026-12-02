# Item Category dropdown (Work Order Components)

## What changes
On the Components tab in Create and Change, the IC (Item Category) box becomes a dropdown with all options from your screenshot:
- C Compatible Unit
- L Stock item
- M Intra material
- N Non-stock item
- R Variable-size item
- T Text item

Behavior:
- Only the letter (C, L, M, N, R or T) is sent to SAP, in the same field as today (ITEM_CAT / POSTP), so the request to SAP stays the same.
- New rows start blank ("Select"). Existing orders show the SAP value. If SAP sends another letter (one not in this list), it still appears as an extra option, so nothing is lost.
- The dropdown shows even when the saved API body has no item category field, like the Calculation Key fix. In that case the choice stays on screen only, as it does today.
- Display stays read-only. Checks, material lookup and the other columns don't change.
- The dropdown is wider than the current narrow IC box so you can read the descriptions.

## Technical details
- New `src/lib/workOrderItemCategories.ts`: the six code/description pairs above + `itemCategoryOptions(current)` adds an unknown current value.
- `CreateWorkOrder.tsx` Components cells: add a select branch for columns whose aliases include `ITEM_CAT`/`POSTP` in both the bound-field path (`updateComponent`/`updateConfiguredValue`) and the `!field` draft path (`uiFields`). Not in Display mode.
- Widen the IC column in `workOrderComponentColumns.ts` (60 → 140).
- Test `workOrderItemCategories.test.ts`: C, L, M, N, R, T order, and an unknown value is kept. Add the option list to the Work Order options memory.
