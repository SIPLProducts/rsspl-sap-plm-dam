# Maint Act transfer to Work Order Create

## Confirmed current behavior
- Notification Actions builds its table columns from the live SAP response, so `MAINT_ACT` appears as **Maint Act** when SAP returns it.
- **Convert to Work Order** navigates to Work Order Create and passes the existing notification prefill object.
- The prefill currently carries notification number, description, equipment, functional location, planning plant, work center, planner group and order type, but not Maint Act.
- Work Order Create already binds **Maintenance Activity Type** to `ILART`; its existing prefill overlay can populate that field without adding a new request field.

## Required behavior
- Hide the **Maint Act** column from the Notification Actions table, including before conversion, as requested.
- Keep the raw SAP Maint Act value available internally even though its column is hidden.
- When the user clicks **Work Order** or **Convert to Work Order**, transfer that notification's Maint Act value into Work Order Create's **Maintenance Activity Type** field.
- Show the transferred value in Work Order Create and let the existing `ILART` binding and Create payload mapping handle it.
- Preserve all existing API configurations, request structures, validations, permissions, other prefill values and other screens. Do not add a Maint Act key to the Work Order request and do not create a Work Order automatically.

## Implementation steps
1. Extend the notification-to-Work-Order prefill helper with `MaintenanceActivityType`.
2. Read Maint Act from the selected notification's retained SAP response using case-insensitive support for `MAINT_ACT`, `MAINTACT` and `MAINACT`, including the existing nested notification response shape. Trim the value and leave it blank when SAP did not return it.
3. Keep the existing non-blank prefill overlay behavior so a missing Maint Act value does not erase a configured Work Order default, and so configuration hydration does not discard a transferred value.
4. Filter the Maint Act column out of the Notification Actions display-field list only. Do not remove it from `SapResponse`, normalization, filtering data or any API payload.
5. Reuse both existing conversion buttons and their current access and already-assigned-order guards; no additional SAP fetch or write is needed because the value is already present in the loaded notification row.
6. Add focused regression tests for extraction, blank-value behavior, hidden-column rendering and the converted value reaching Work Order Create's existing Maintenance Activity Type binding.

## Technical boundaries
- Expected files: `src/lib/notificationToWorkOrder.ts`, `src/pages/Notifications.tsx`, and focused tests; Work Order Create should need no payload-builder change because `applyWorkOrderPrefill` already targets `MaintenanceActivityType` and the existing builder maps it to `ILART`.
- This is presentation and prefill only: no database, Cloud function, middleware, QAS deployment or SAP write changes.
- Change and Display Work Order remain unchanged; only Work Order Create receives the conversion prefill.

## Verification
- Unit tests prove `004` from SAP reaches `MaintenanceActivityType` as `004`, blank Maint Act preserves the existing template value, and no extra request key is introduced.
- Component/browser checks with controlled SAP responses prove Maint Act is absent from Notification Actions, both conversion entry points still work, and Work Order Create displays the transferred value in Maintenance Activity Type.
- Confirm existing notification prefill values, permissions, validations and Work Order Create behavior remain unchanged; run the focused tests and review the build check.
