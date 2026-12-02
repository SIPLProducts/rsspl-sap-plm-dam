# Planning Plant lookup on Work Order

## What changes
- The Planning Plant box in Work Order Create and Change ("Person responsible" section) gets the same lookup button as Planner Group and Main Work Center.
- The popup loads its list live from SAP each session, with nothing built in. It is searchable, for example "0001 - Werk 0001" or "3000 - HO-Re Sustainability Limited". Entries with no code are skipped.
- Picking one puts its code (e.g. `3000`) in the box. You can still type in it, and the required star stays.
- Display stays read-only with no button.

## What stays the same
- No new API. The list is the `iwerk` list from the same F4 lookup reply the Notification Planning Plant already uses.
- The value goes to SAP in the same Planning Plant field as before, so Create and Change requests are unchanged. Checks are unchanged too.

## Technical details
- `SapF4PickerButton.tsx`: add `'iwerk'` to the field type. `workOrderF4Field` maps `IWERK` and `PLANPLANT` to `'iwerk'`. `workOrderF4Label` returns "Planning plant".
- The `CreateWorkOrder.tsx` render sites already use these helpers, so the screen logic doesn't change.
- Test: the uploaded `iwerk` sample gives `0001` with "Werk 0001". `IWERK` maps to `'iwerk'`.
