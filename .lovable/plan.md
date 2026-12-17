# Match Create Maintenance Order to Change

## Requested result
Use Change Maintenance Order as the reference for Create field widths, label alignment, control heights, and spacing, including Description and all tab fields. Keep Change itself unchanged.

## Confirmed starting point
Both screens use `CreateWorkOrder.tsx` and the same Work Order stylesheet. Some controls differ by mode: for example, Create uses an Order Type dropdown while Change uses an input. Operations and Components already use shared column-width definitions. The uploaded Change screenshot is the visual reference; its record values are not Create defaults.

## Implementation
- Compare matching fields in both screens at the same viewport, using controlled configurations and realistic loaded Change data to establish the reference dimensions.
- Match Create’s Order Type and Order Number control widths to Change, leaving Description the same remaining-row width and aligned height.
- Match field rows, label columns, input areas, lookup-button placement, and section spacing throughout General Information and the remaining tabs.
- Keep the existing shared Operations and Components widths; correct only any Create-specific control sizing that differs from the matching Change field.
- Use stable layout widths, not label-measuring or value-dependent sizing. Keep widths stable while typing and selecting dropdown options.
- Preserve Create dropdowns, calendars, lookups, required indicators, field values, validations, calculations, Add/remove, Save and Cancel. Retain legitimate mode-specific fields and actions; do not add Change-only response fields or copy loaded values into Create.
- Ensure narrow screens reflow or scroll appropriately without cutting off Description, overlapping labels, or causing page-level horizontal overflow.

## Technical approach
Keep changes in Work Order presentation code and locally scoped CSS. Prefer the existing shared layout rules, with explicit Create-only adjustments where needed to reproduce Change dimensions without altering Change or Display. Do not change SAP configuration, payload builders, mappings, transport, or business logic.

## Verification
- Compare matching field widths, heights, label alignment, and spacing in Create and Change at identical desktop, 889px, and mobile viewports.
- Check all tabs, populated Operations/Components tables, frozen columns, and horizontal scrolling.
- Verify field edits and dropdown selections survive tab changes, and lookups and row actions retain their existing behavior.
- Run relevant existing Work Order tests, distinguish pre-existing failures, and verify a controlled simulated Create Save and saved-order readback without live SAP writes.
- Confirm no new preview build or browser errors, and that Change and Display layouts remain unchanged.
