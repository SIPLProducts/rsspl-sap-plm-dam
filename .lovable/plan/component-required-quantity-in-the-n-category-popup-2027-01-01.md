# Component Required Quantity in the N Category Popup

## Scope
- Apply only to the **Create Work Order** and **Change Work Order** Component tab.
- When the user opens the N Category External Processing popup, its **Requirement Qty** must show the current **Reqmt Qty** entered for that same component row.
- Reopening the popup after changing Reqmt Qty must show the latest table value, not the default `1`, an older SAP-loaded quantity, or a previously saved popup quantity.
- Leave Display Work Order, Operation External Processing, all other popup fields, Component Fetch, validations, and Create/Change SAP payload mappings unchanged.

## Implementation
- In `src/pages/CreateWorkOrder.tsx`, use the existing `componentCellValue` helper with the current quantity aliases (`MENGE`, `BDMNG`, `REQUIREMENT_QUANTITY`) when preparing the selected component's N Category popup.
- Pass that current value through the dialog's existing `quantity` input and make it the component popup's current `MENGE` value, so a stale `drafts.MENGE` cannot override the table value.
- Preserve the existing blank-quantity default behavior, popup editing, OK/Close handling, purchasing-field drafts, late Component Fetch responses, and write builders. Do not add or rename any SAP request keys.
- Keep the change at the component-popup call site; do not alter the shared Operation popup's quantity precedence.

## Verification
- Extend the existing Work Order component interaction tests to cover:
  - Create: add a component, enter Reqmt Qty `2`, choose N, and confirm the popup Requirement Qty is `2` rather than the default `1`.
  - Change: replace an SAP-loaded quantity with `2`, choose N, and confirm the popup uses `2` rather than the loaded value.
  - Close and reopen after changing the table quantity again, including after a previously confirmed popup value, and confirm the latest table quantity wins.
- Run the focused component popup tests plus existing Component Fetch and Create/Change payload tests to confirm request and write contracts remain unchanged.
- Check the running app with mocked component data in both Create and Change, then review the latest build result. No live SAP write or QAS deployment is included.
