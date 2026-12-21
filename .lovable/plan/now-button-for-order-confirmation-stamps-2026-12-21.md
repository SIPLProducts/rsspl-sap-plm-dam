# Now button for Order Confirmation stamps

## Requested change
Add **Now** immediately beside **Done** in the time picker shown in the screenshot, preserving its size, dropdowns and surrounding layout.

## Behavior
- Clicking Now captures the device’s current local date and time, including seconds, at that moment.
- Populate the chosen stamp’s time and its corresponding date: Work Start, Work Finish or Forecast End. Do not alter other stamps or rows.
- Each click takes a fresh reading of the system clock; do not continuously overwrite the values after clicking.
- Leave the picker open so the user can review or adjust the values, then use Done as before.
- Preserve manual entry, existing values when opening the picker, disabled controls, validations and current SAP payload formats.

## Implementation
1. Add a compact secondary Now button beside Done in the existing Order Confirmation time picker.
2. Pass a stamp-specific action from both the table and Actual Data dialog. Use a single clock reading for the paired date/time and the existing date/time conversion functions to retain each field’s format.
3. Resolve date fields from the existing row and stamp mappings; do not invent fields or extend SAP request contracts. Keep the table and Actual Data dialog synchronized through their existing row state.

## Technical details
- The screenshot matches `OrderConfirmationTimeInput`, which currently provides Hours, Minutes, Seconds and Done.
- Existing date/time pairings are defined in `orderConfirmationDetailLayout`; both the table and Actual Data dialog already use the same time input.
- Keep SAP save builders and unrelated shared date/time controls unchanged. No database changes or deployment are required.

## Verification
- Add focused clock-controlled tests for each stamp, paired date/time updates, repeated clicks, compact and colon-separated time formats, date formats and isolation from other rows/stamps.
- Verify Done, manual editing and opening an existing blank or 24:00:00 value still behave as before.
- Check the running screen’s table and Actual Data dialog, button placement, synchronization and disabled behavior, then check the latest build results.
