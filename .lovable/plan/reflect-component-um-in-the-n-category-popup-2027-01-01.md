# Reflect Component UM in the N Category popup

## Scope
In Work Order Create and Change, show the current component UM value in the small unit box beside Requirement Qty in the N Category popup. Preserve field behavior, validations, SAP mappings, and all other fields and screens.

## Confirmed current behavior
- The component UM value is held by the existing component unit binding (`EINHEIT` / `Unit`).
- The component popup currently receives an empty `unit` value, and its initializer can use an older confirmed `MEINS` draft or SAP row value instead.
- The popup unit box is already read-only; it will remain read-only.
- Required Quantity already uses the latest component-table value when the popup opens.

## Implementation
1. Read the current UM from the same component-table accessor used for Required Quantity, using the existing unit-column aliases.
2. For Create and Change only, pass this value to the component popup and make it authoritative over older popup unit drafts and loaded values. An intentionally cleared UM must display blank rather than resurrecting an older unit.
3. Apply the handoff every time the popup opens, including reopening after a UM edit or popup confirmation. Keep each component's unit isolated to its own row.
4. Leave Required Quantity synchronization, popup controls, component lookups, material guards, Display Work Order, and Operation popups unchanged.

## Technical details
- Limit the application change to the component popup handoff in `src/pages/CreateWorkOrder.tsx`.
- Populate the popup's existing `MEINS` presentation value from the existing component UM value; do not add `MEINS` to Component Fetch or Create/Change request builders.
- Retain the component's existing `EINHEIT` write mapping and the nine supported purchasing-field mappings unchanged.
- Do not introduce hardcoded units, extra lookups, backend changes, or QAS deployment.

## Verification
- Extend the existing component popup tests for both Create and Change: entered UM appears on opening; a later edit appears on reopening; blank UM stays blank; a second component does not borrow the first component's unit.
- Cover a loaded Change unit and an older confirmed popup draft so neither overrides the current table value.
- Run the focused component, popup, Required Quantity and payload-contract tests.
- Check Create and Change in the browser with mocked SAP data, including opening and reopening, without live SAP writes.
- Confirm the latest build check is clean.
