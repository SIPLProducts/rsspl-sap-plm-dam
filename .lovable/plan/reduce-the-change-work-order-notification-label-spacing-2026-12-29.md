# Reduce the Change Work Order Notification label spacing

## Scope
- Change only the Notification field in the Change Work Order → Person responsible card.
- Preserve its current value, notification eye button, editing/navigation behavior, SAP binding, and all other fields.

## Presentation change
- Replace the Notification field’s fixed label column with a natural-width label column above the phone breakpoint.
- Keep only the existing 6px gap between the label and its value control, removing the unused label-column space shown in the screenshot.
- Keep the input and eye button on the same row, aligned with Person Responsible and vertically centered.
- Leave the paired rows, other labels, responsive phone layout, and all other cards unchanged.

## Technical details
- Add a Notification-specific presentation class to both `renderHeaderField` and the fallback `renderSapSlot` path in `src/pages/CreateWorkOrder.tsx`; do not change `QMNUM` values or bindings.
- Scope the CSS to Change mode, the Person responsible card, and the Notification class in `src/styles/work-order-workspace.css`. Use `max-content` for the label and `minmax(0, 1fr)` for the value, with the existing 6px column gap.
- No API configuration, payload, validation, or SAP write changes.

## Verification
- Extend `src/test/WorkOrderPersonPairs.test.tsx` to confirm the Notification field retains its value and presentation class, and the eye button still opens the existing notification display path.
- Run the focused Work Order tests.
- In the preview with stubbed SAP data, measure the Notification label-to-input gap in Light, Dark, and Glass at 1280px, 1920px, and 889px; confirm it is 6px and other fields remain in place. Check 390px to confirm phone layout is unchanged.
- Confirm no browser errors and review the latest build result; make no live SAP writes.
