# Maintenance Plant lookup on Work Order

## What changes
- The Maintenance Plant box in Work Order Create and Change ("Person responsible" section) gets the same lookup button as Planning Plant.
- The popup loads its list live from SAP, with no built-in data, and you can search it by code or name. Entries without a code are skipped.
- Picking one puts its code in the box. You can still type in it.
- Display stays read-only with no button.

## What stays the same
- No new API. The list is the `swerk` list from the same F4 lookup reply that the Notification Maintenance Plant already uses.
- The value goes to SAP in the same Maintenance Plant field as before, so Create and Change requests don't change. Checks don't change either.

## Technical details
- `SapF4PickerButton.tsx`: add `'swerk'` to the field type, map `SWERK` and `MAINTPLANT` to `'swerk'` in `workOrderF4Field`, and have `workOrderF4Label` return "Maintenance plant".
- The `CreateWorkOrder.tsx` render sites already use these helpers, so the screen logic doesn't change.
- Test: an `swerk` code/text sample is read correctly, and `SWERK` maps to `'swerk'`.
