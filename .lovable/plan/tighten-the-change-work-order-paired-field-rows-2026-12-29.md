# Tighten the Change Work Order paired-field rows

## What you will see
On the Change Work Order screen, the Person responsible card's two rows become compact: each box sits directly beside the `/` with one small even gap, instead of the `/` floating in the middle of a wide empty area.

## Measured current state
At a 1280px window the first box ends at x=760, the `/` is centred at x=832, and the second box starts at x=894 — about 134px of empty space between the two boxes, with the `/` in the middle of it.

## Approach
- `src/pages/CreateWorkOrder.tsx`: the `/` becomes a real item placed between the two boxes instead of an overlay positioned over the second box's hidden label area. Presentation only.
- `src/styles/work-order-workspace.css`: the paired row becomes a left-aligned row of label, box, `/`, box with one small even gap; the second box no longer reserves the wide hidden-label area that pushes it away from the `/`.
- Each box keeps its present width, height, font, border, search button and accessible name.
- Existing phone behaviour (the pair scrolls sideways) and tablet stacking stay as they are.

## Verification
- Measure the four boxes and both `/` marks before and after at 1280px and 889px across Light/Dark/Glass: box sizes unchanged, and the gap between each box and the `/` small and equal on both sides.
- Run the Work Order focused tests (WorkOrderPersonPairs, WorkOrderHeaderWorkCenter, WorkOrderReadOnlyCards, WorkOrderPriority) and check the build log.

## Not changing
- No SAP request, payload, field binding, validation or other screen changes.
