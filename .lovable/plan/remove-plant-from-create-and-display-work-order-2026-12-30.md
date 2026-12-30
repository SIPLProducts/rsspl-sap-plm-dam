# Remove Plant from Create and Display Work Order

## Current behavior
- The Person responsible renderer hides the lower-right Plant (`VAWRK`) field only in Change Work Order.
- Create and Display can still render that field and can append a `Work Center Plant` slot when `VAWRK` is absent from the section slots.
- `VAWRK` is also used by equipment lookup, Maintenance Plant defaulting, and existing SAP request handling; those behaviors must remain unchanged.

## Implementation
1. Extend the existing Person responsible presentation guard so the `VAWRK` slot is not rendered in Create, Change, or Display Work Order.
2. Remove the Create/Display-only fallback that appends `Work Center Plant`; do not remove `VAWRK` from field metadata, equipment lookup targets, state, defaults, or Create/Change request builders.
3. Leave Planning Plant (`IWERK`), Maintenance Plant (`SWERK`), Person Responsible, Notification, Maintenance Activity Type, and the two paired rows unchanged.
4. Keep the existing grid, label widths, gaps, control sizes, and responsive styling. Removing the lower-right field should leave the remaining fields in their current columns without moving or resizing them.

## Technical details
- Primary change: `src/pages/CreateWorkOrder.tsx`, inside `renderSapSection` for `sap-person` only.
- Update `src/test/WorkOrderPersonPairs.test.tsx` to assert that `Plant` / `Work Center Plant` is absent in Create, Change, and Display, while Planning Plant and Maintenance Plant remain present with their existing values and behavior.
- No database, API configuration, SAP payload, validation, navigation, or permission changes.

## Verification
- Run the focused Person responsible tests and related Work Order payload tests.
- Check Create and Display in the browser at desktop and phone widths, with a Change regression check; use stubbed SAP responses and make no live SAP writes.
- Confirm the remaining fields stay aligned and the build has no errors.
- No QAS deployment is included.
