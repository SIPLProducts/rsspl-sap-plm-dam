# Match the Person responsible value boxes

## Current behavior
- In Create, Change and Display Work Order, the paired Planner Group / Planning Plant and Work Centre / Plant rows use compact fixed-width value boxes on desktop.
- Person Responsible, Maintenance Activity Type and Notification Number use wider single-field controls, so their value boxes do not match the paired rows.
- Maintenance Activity already has its F4 search button, and Notification has its existing eye-button navigation when a value is present.

## Changes
1. Scope the adjustment to the Person responsible card in all three Work Order modes.
2. Make the Person Responsible, Maintenance Activity Type and Notification Number value boxes use the same compact width, height and vertical spacing as the first value box in each paired row above.
3. Align their value-box starting position with the first paired value box by using the same label-column width and label-to-value gap. Keep the existing field order and labels.
4. Keep the Maintenance Activity F4 button and Notification eye button immediately beside their respective value boxes, without stretching the boxes or changing button behavior.
5. Remove or override only the existing single-field desktop width rules that make these three boxes wider. Leave the paired rows, narrowed card width, other cards and mobile layout unchanged.
6. Preserve `VERAN`/`PERNR`, `ILART` and `QMNUM` bindings, F4 selection, manual entry, Notification navigation, Display read-only behavior, validations and every Create/Change SAP payload.

## Technical details
- Presentation-only changes belong in `src/styles/work-order-workspace.css`, using the existing Person responsible and single-field selectors.
- Reuse the paired rows’ compact sizing variables where practical instead of introducing a second set of dimensions.
- No request builders, field metadata, API configuration or data-loading code changes are needed.

## Verification
- Run the existing focused Person responsible tests to confirm field order, editing, F4 selection and Notification navigation remain unchanged.
- In the browser, compare the three lower input bounding boxes with the first paired input in Create, Change and Display: equal width and height, aligned left edges and consistent row spacing.
- Check Light, Dark and Glass themes, plus a phone viewport, for readable labels, adjacent action buttons and no new overflow.
- Review the build result. No live SAP writes or QAS deployment are included.
