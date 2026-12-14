# Simplify the Cancel Confirmation display table

## Visible columns
Keep the selection checkbox and these nine data columns, in the screenshot order:
1. Opr. No.
2. Conf. No.
3. Final Conf.
4. Reversed
5. Pstg Dt.
6. Work Ctr
7. Act. Work
8. Unit
9. Description
10. Record Type

Remove Co, SubO, Ca., Spl and Activity. Rename the retained headings to match the reference, using the correctly spelled **Record Type**.

## Preserve existing behavior
- Change only the Cancel Confirmation overview table's headings and rendered cells.
- Keep the operation grouping, existing values, selection checkboxes, scrolling and Cancel Selected behavior.
- Keep Description as currently rendered: operation descriptions remain on operation rows; confirmation Description cells stay unchanged. Do not introduce new response bindings.
- Retain all underlying response fields and identities used for cancellation, even when their columns are hidden.
- Leave API configuration, payloads, response mappings, cancellation reason and results dialogs, and other screens unchanged.

## Technical approach
Update `COLS` and the corresponding operation/confirmation row cells in `OrderConfirmationCancel.tsx` together so every row aligns with the ten retained data columns plus selection.

## Verification
- Run the existing Cancel Confirmation display and cancellation tests.
- Open a populated table with controlled SAP replies and confirm the retained column order, row alignment, unchanged values and selection behavior.
- Check the table at desktop and narrow widths, retaining horizontal scrolling where needed.
