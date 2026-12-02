# Main Work Center lookup on Work Order

## What changes
- The Main Work Center box in Work Order Create and Change ("Person responsible" section) gets the same lookup button already used next to Planner Group, Functional Location and Equipment.
- Clicking it opens a searchable popup listing the work centers SAP returns, for example "3750CI - CIVIL DEPARTMENT" and "3750EL - Electrical Department". Entries with no code are skipped, such as the blank "Employes" heading.
- Picking one puts its code (e.g. `3750EL`) in the box. You can still type in the box yourself.
- Display stays read-only with no button.

## What stays the same
- No new API. The list comes from the `arbpl` list in the same F4 lookup reply the app already uses, loaded once and remembered.
- The value goes to SAP in the same Main Work Center field as today, so Create and Change requests don't change. The checks don't change either.
- The Work Center column on the Operations tab, and its Enter lookup, don't change.

## Technical details
- `SapF4PickerButton.tsx`: add `'arbpl'` to the field type. `workOrderF4Field` maps `VAPLZ`, `GEWRK` and `MWRK_CENT` (the header keys only, not operation `ARBPL`) to `'arbpl'`. `workOrderF4Label` returns "Main work center".
- The two `CreateWorkOrder.tsx` render sites already use these helpers, so no screen logic changes.
- Test: the uploaded `arbpl` sample gives `3750CI` with "CIVIL DEPARTMENT" and drops the blank row. `VAPLZ` maps to `'arbpl'` and `ARBPL` maps to nothing.
