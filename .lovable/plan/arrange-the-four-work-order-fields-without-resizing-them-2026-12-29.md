# Arrange the four Work Order fields without resizing them

## Scope
Change only the first four fields in the **Person responsible** card on Change Work Order. The current screen renders these as individual fields in two columns. Arrange them as two paired rows, following the second screenshot’s order, but retaining the first screenshot’s compact field sizes and styling.

## Requested layout
```text
Planner Group / Planning Plant    [current Planner Group] / [current Planning Plant]
Work Centre / Plant               [current Main Work Center + search] / [current Maintenance Plant + search]
```
- Align the two combined labels, first controls, slash separators and second controls consistently.
- Preserve each control’s current width, height, font, border, corners and search-button size; do not recreate the larger rounded controls from the reference.
- Keep required indicators and separate accessible names for each input.
- Do not introduce plant-description columns, sample values, or new dropdowns. The reference determines the arrangement, not new controls or data.
- Leave Person Responsible, Notification, Maintenance Activity, Plant and all other fields in their existing positions with their existing alignment and styling.
- Leave Create and Display Work Order unchanged.

## Preserve functionality
- Reuse the existing controls and their current value/update handlers, manual entry, F4 searches, keyboard behavior and validation.
- Planning Plant retains its existing IWERK binding.
- The second row retains the existing Main Work Center binding and Maintenance Plant SWERK binding; the visible label “Plant” must not switch its value to VAWRK or another Plant key.
- Keep blank values and existing defaulting behavior unchanged.
- Make no changes to SAP requests, payload builders, API settings or saved data.

## Technical changes
1. In `src/pages/CreateWorkOrder.tsx`, add a Change-only paired presentation for the first four Person responsible slots, reusing the existing mapped/fallback field controls rather than introducing a separate value-mapping path.
2. In `src/styles/work-order-workspace.css`, scope layout rules to these two paired rows only. Preserve measured current control sizes; do not change shared input styles or the remaining card grid.
3. Keep both values and the separator together on narrow screens; allow the combined label to wrap above the pair if necessary rather than resizing controls or unrelated fields.
4. Update `src/test/WorkOrderPersonPairs.test.tsx` to exercise the two separate plant bindings, manual entry, work-center search selection and existing blank/default behavior.

## Verification
- Compare before/after control measurements for all four fields at the same viewport and theme, including search buttons.
- Check both rows’ order and separator alignment at desktop and the supplied 889px viewport, plus phone layout.
- Confirm unaffected fields retain their dimensions and positions, and Create/Display retain their original presentation.
- Check Light, Dark and Glass themes.
- Run the focused Work Order tests and review the latest build check. Do not send a live SAP write solely to verify this presentation change.
