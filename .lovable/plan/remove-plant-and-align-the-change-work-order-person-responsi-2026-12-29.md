# Remove Plant and align the Change Work Order Person responsible card

## Scope
- Change only the Change Work Order → Person responsible card.
- Hide the lower-right **Plant** field backed by `VAWRK`; do not remove Planning Plant or Maintenance Plant.
- Keep Create and Display Work Order, all other cards, tabs, and functionality unchanged.

## Presentation changes
- Remove only the visible Plant/VAWRK slot from Change mode. Retain its loaded value, defaulting behavior, internal form state, and SAP bindings.
- Keep the two paired rows unchanged: Planner Group / Planning Plant, then Work Centre / Plant, with compact 92px desktop controls and tightly spaced `/` separators.
- Keep Person Responsible and Notification on the same row, with Maintenance Activity Type on the following row in the left column; do not reorder their values or insert a replacement field.
- Use consistent label-to-control alignment, 6px vertical row spacing, and 16px desktop column spacing. Keep labels readable, controls vertically centered, and existing F4/search buttons aligned with their inputs.
- Preserve the existing responsive stacking and phone behavior; do not change the top header or other section cards.

## Technical details
- In `src/pages/CreateWorkOrder.tsx`, suppress the `VAWRK` presentation slot in Change mode only, including the fallback slot currently appended when the section does not define it. Do not remove `VAWRK` from form data, lookups, defaults, or request builders.
- Add narrowly scoped Change-mode Person responsible styles in `src/styles/work-order-workspace.css`; avoid global field or card selector changes.
- No API configuration, payload, validation, or SAP write changes.

## Verification
- Extend `src/test/WorkOrderPersonPairs.test.tsx` to confirm Plant/Work Center Plant is absent while Planning Plant, Maintenance Plant, and the other fields retain their values, editing, F4 behavior, and existing Maintenance Plant defaulting.
- Run the focused Work Order tests.
- In the preview with stubbed SAP data, check Light, Dark, and Glass at 1280px, 1920px, 889px, and 390px: Plant is absent, remaining rows are aligned and evenly spaced, paired controls remain compact, and no other card changes.
- Confirm no browser errors and review the latest build result; make no live SAP writes.
