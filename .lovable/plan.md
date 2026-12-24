# Hide the Order Confirmation Select All label

The Order Confirmation table header renders a visible **Select All** label beside the checkbox. The checkbox already has the accessible name **Select all records**.

## Change
- Remove only the visible Select All text.
- Retain the checkbox, its accessible name, select-all behavior and partial-selection indicator.
- Preserve the existing header width, spacing, frozen-column positioning and table layout.
- Leave individual record selection, confirmation actions, validations and SAP requests unchanged.

## Verification
- Run the existing Order Confirmation selection tests for selecting all, clearing all and partial selection.
- Check the running screen with controlled records: text hidden, checkbox visible and functional, table alignment unchanged.
- Confirm the latest build checks pass.
