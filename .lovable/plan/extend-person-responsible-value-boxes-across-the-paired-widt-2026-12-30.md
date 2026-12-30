# Extend Person responsible value boxes across the paired width

## Current behavior
- Person Responsible, Maintenance Activity Type and Notification Number currently match only the first paired value box’s visible width.
- The two paired rows contain a second value box after the `/` separator, so the three lower boxes end too far to the left.
- The lower boxes already share the paired rows’ left alignment, height and row spacing.

## Changes
1. Scope the width adjustment to the Person responsible card in Create, Change and Display Work Order.
2. Make each of the three lower value boxes start at its current aligned left edge and extend to the right edge of the second paired value box—the box after the `/`—so the width spans both paired boxes and the separator spacing between them.
3. Keep the existing height, label alignment, left edge and vertical row spacing unchanged.
4. Keep the Maintenance Activity F4 button and Notification eye button immediately beside their wider boxes, without overlap or changing their behavior.
5. Replace the previous single-field width calculation that matched only the first paired box. Leave the paired rows, card width, other fields, other cards and phone layout unchanged.
6. Preserve `VERAN`/`PERNR`, `ILART` and `QMNUM` bindings, F4 selection, manual entry, Notification navigation, Display read-only behavior, validations and all SAP payloads.

## Technical details
- Change only the scoped presentation rules in `src/styles/work-order-workspace.css`.
- Derive the single-field width from the existing paired-box sizing and separator gaps rather than adding unrelated field styling.
- No component bindings, request builders, API configuration or data-loading code changes are needed.

## Verification
- Run the focused Person responsible tests to confirm editing, F4 selection and Notification navigation remain unchanged.
- In the browser, verify each lower input’s left edge equals the first paired input’s left edge and its right edge equals the second paired input’s right edge; confirm equal heights and unchanged row gaps in Create, Change and Display.
- Check Light, Dark and Glass themes and a phone viewport for readable labels, adjacent action buttons and no new overflow.
- Review the build result. No live SAP writes or QAS deployment are included.
