# Reduce the Change Work Order Notification value-to-eye gap

## Confirmed findings
- The supplied screenshot shows unnecessary space between the Notification value control and its eye icon.
- In the Change Work Order Person responsible card, the `QMNUM` input and **View notification** button are rendered together in a flex wrapper with a small `gap-1`, but the wrapper occupies the full value column under the existing desktop split-row CSS.
- The current `work-order-notification-field` rule compacts only the label-to-value spacing; it does not constrain the value-and-icon wrapper.
- The eye button navigates to `/notifications/:notificationNumber/display`. Its handler, the `QMNUM` value, and the SAP binding do not need to change.

## Changes
1. Make only the Change Work Order Notification value-and-eye group content-sized so the eye button follows the input directly, with the existing small gap rather than the remaining flexible column space.
2. Preserve the input's current computed width and height, the eye button's size and icon, their vertical alignment, and the existing label-to-value spacing.
3. Keep the change scoped to the Change Work Order Person responsible card. Leave Create, Display, other Work Order fields, and any other notification-eye renderings unchanged.
4. Preserve manual entry, `QMNUM`, the **View notification** navigation, validations, API mappings, and all other functionality.

## Technical details
- Add a dedicated class to the `QMNUM` value-and-button wrapper in `src/pages/CreateWorkOrder.tsx` so the spacing can be targeted without affecting other flex rows.
- In `src/styles/work-order-workspace.css`, override the generic full-width value-wrapper rule only for Change Work Order's Person responsible Notification field. Use a content-sized inline flex wrapper with `max-width: 100%` and the existing 4px gap; prevent the input from stretching the wrapper while retaining its measured width.
- Measure the current input and button boxes before editing. If the generic `w-full` input rule would change the input width when the wrapper becomes content-sized, add a scoped input flex/width override that preserves the measured width at each breakpoint.
- Extend `src/test/WorkOrderPersonPairs.test.tsx` to identify the compact wrapper and retain the existing value and eye-button navigation assertions.
- No request builders, SAP payloads, API Settings, database objects, server functions, or deployment configuration change.

## Verification
- Run the focused Work Order tests, including the Notification value and navigation test.
- In the running preview, compare before/after input and eye-button geometry: the input keeps its width, and the button's left edge is approximately 4px after the input's right edge rather than being pushed to the column end.
- Check Light, Dark, and Glass themes at desktop, wide-screen, tablet, and phone widths; confirm no clipping, overlap, overflow, or change to other fields.
- Confirm the eye button still opens the matching Notification Display screen and that no browser errors occur.
- Review compilation results. Do not perform live SAP writes or deploy to QAS.
