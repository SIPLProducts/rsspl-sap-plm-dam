# Remove Actual Data field underlines

## Goal
Remove the horizontal separator lines displayed beneath fields on **Order Confirmation → Display → Actual Data**, as shown in the screenshot. Keep every field, value and existing behavior unchanged.

## Changes
- Update only `src/components/order-confirmation/ActualDataView.tsx`.
- Remove the bottom-border styling from the shared `Row` renderer so Order, Oper./Act., System Status and all Confirmation Data / Total Confirmation Data field rows no longer show underlines.
- Remove the matching bottom border from the Final Confirmation / No Remaining Work / Clear Open Reservations checkbox row.
- Preserve panel borders, panel headings, spacing, alignment, field widths, read-only values and the Confirm. text row.

## Preserve
- Do not remove or rename any fields.
- Do not change SAP detail requests, response parsing, mappings, payloads, validations, navigation or SweetAlert behavior.
- Do not change the editable Order Confirmation Actual Data dialog, Confirmation Overview, Cancel Confirmation or API Settings.

## Verification
- Run the existing focused Order Confirmation detail/display tests.
- Check the running Actual Data screen with controlled API data at desktop and phone widths: all fields and values remain visible, the field-row underlines are gone, and no other screen is affected.
- Confirm the build remains clean.
