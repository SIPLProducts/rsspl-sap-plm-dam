# Make Time confirmation lines editable

## What changes
- Every cell in the Time confirmation table becomes an editable box instead of plain text: work, units, dates (date picker), times, reason, text, and so on. Yes/No columns (Final Confirmation, No Remaining Work, Clear Reservations) become clickable checkboxes.
- Confirmation Number and Confirmation Counter stay read-only. They identify the SAP record, and changing them would confirm the wrong line.
- Clicking a row still selects it. Edits to the selected row go straight into the values that Confirm sends, so pressing Confirm saves them through the existing SAP Order Confirmation call.
- Editing another row selects that row first, so the values sent always come from the row being edited.
- Fetch, the Order section, validations, the Confirm payload layout and success/error handling all stay as they are.

## Technical details
- `src/pages/OrderConfirmation.tsx`: add `updateLine(index, key, value)`. It updates `orderDetails.OPERATIONS[index]` and then runs `pickOperation(updatedRow)`, which uses the existing `mapMassFetchRowToForm`, so the form and payload get the edited values.
- Render cells as `Input` by column kind: `date` uses a date input that converts between YYYY-MM-DD and SAP's stored format, `flag` uses a Checkbox that writes 'X' or ''. Use `stopPropagation` so typing does not re-trigger the row click.
- `src/lib/orderConfirmationLines.ts`: add a small helper that lists the read-only keys (CONFIRMATION_NUMBER, CONFIRMATION_COUNTER, RUECK) and a date round-trip helper. Add tests for these to the existing test file.
- No API config, payload builder or validation code changes.
