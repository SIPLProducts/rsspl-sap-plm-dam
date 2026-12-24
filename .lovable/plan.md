# Remove Additional fields from Order Confirmation

## Goal
Remove the entire **Additional fields** section shown in your screenshot from the Order Confirmation screen.

## Confirmed current behavior
The screen renders this section separately from the operation table and Actual Data dialog. Its contents come from configured fields placed in the Additional group.

## Change
- Remove only the visible Additional fields section and its inputs from Order Confirmation.
- Retain underlying field values, configuration, grouping helpers, validations and SAP request mappings; do not delete or clear hidden values.
- Leave Fetch, operation selection, Actual Data, time pickers, Save, Cancel and other confirmation screens unchanged.

## Verification
- Check with a configuration containing Additional fields that the section no longer appears.
- Run focused confirmation regression tests and check the screen with controlled SAP replies, confirming existing operation selection and Save requests remain unchanged.
- Check application validation after the change. No live SAP writes or QAS deployment are included.
