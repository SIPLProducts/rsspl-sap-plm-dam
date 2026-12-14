# Remove Reason for Confirmation from Order Confirmation

- Hide the **Reason for Confirmation** column and its row fields from the Order Confirmation table shown in the screenshot.
- Apply the exclusion only when this screen builds its displayed columns, covering `REASON` and its existing `GRUND` alias.
- Preserve the underlying response values, field mappings, request payloads, validation and business logic. Leave other screens, dialogs and all remaining columns unchanged.

## Technical approach
The screen currently renders its table using `lineColumns` derived from `buildLineColumns`. Add a screen-local presentation filter alongside the existing status-column filter; do not alter the shared mappings or SAP configuration.

## Verification
Run the existing Order Confirmation tests and check the table in the browser to confirm the column is absent, other columns still align, and selection and frozen columns remain functional.
