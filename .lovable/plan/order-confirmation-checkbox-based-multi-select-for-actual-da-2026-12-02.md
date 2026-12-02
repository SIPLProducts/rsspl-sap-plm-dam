# Order Confirmation: checkbox-based multi-select for Actual Data

## What changes
- Remove the round selection button column from the Time confirmation table; keep the existing checkboxes as the only way to select lines.
- Users can tick several lines. **Actual Data** is enabled when at least one line is ticked.
- The Actual Data window shows only the ticked lines; previous/next moves between ticked lines only (e.g. "Line 1 of 2"), in table order.
- Double-clicking a row still opens Actual Data for that row (ticking it if not ticked).

## Unchanged
- Cancel Confirmation still uses the same ticked lines and the same SAP request.
- Save (Mass Create) still sends every line; edits made in the Actual Data window still update the correct table row.
- Fetch, field mapping, blanks, editable Time rows and all SAP contracts stay as they are.

## Technical details
- `OrderConfirmation.tsx`: drop the radio `<td>`/header cell; derive `tickedIndexes = [...selectedLines].sort()`; pass `lines={tickedIndexes.map(i => ops[i])}` to the dialog with a local position index, and map `onChange(pos, key, value)` / `onIndexChange(pos)` back to `tickedIndexes[pos]` before calling `updateLine` / `pickOperation`.
- Row highlight follows ticked state; close the dialog if all ticks are cleared.
- Extend `orderConfirmationDetailLayout.test.ts` (or a small helper test) for the ticked-subset mapping.
