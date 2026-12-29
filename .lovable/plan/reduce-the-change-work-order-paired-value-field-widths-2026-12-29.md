# Reduce the Change Work Order paired value-field widths

## Scope
- Change only the four paired value controls in the Change Work Order → Person responsible card: Planner Group, Planning Plant, Main Work Center, and Maintenance Plant.
- Keep Create and Display Work Order, all other fields, cards, tabs, and functionality unchanged.

## Layout change
- Replace the desktop width calculation for these four controls with a fixed compact width of 92px per control wrapper.
- On wide screens, stop the controls from growing with the card; the remaining space stays to the right of each pair.
- Preserve the existing pair labels, field order, `/` separators and their small even gaps, control heights, fonts, borders, and F4 search buttons. Fields with a search button keep the button inside the same 92px wrapper.
- Leave the existing tablet and phone behavior unchanged; do not alter the top header or any other field widths.

## Technical details
- Update only the desktop `--pair-box-width` rule for `.work-order-person-compact-pair` in `src/styles/work-order-workspace.css`.
- Keep `src/pages/CreateWorkOrder.tsx`, field bindings, SAP payload mappings, validations, and request behavior unchanged.

## Verification
- Run the focused Work Order tests, including `WorkOrderPersonPairs`.
- In the preview with stubbed SAP data, compare the four controls at 1280px and 1920px: they should remain 92px wide, with Main Work Center and Maintenance Plant retaining their search buttons.
- Check 889px and 390px to confirm tablet/phone layout is unchanged, and check Light, Dark, and Glass themes for alignment or styling regressions.
- Confirm no browser errors and review the latest build result; make no live SAP writes.
