# Add a Status column next to Short Text

In the Order Confirmation Time confirmation table, add a read-only "Status" column right after "Short Text of the Operation".

## What it shows
- Each line shows its own SAP status, using the same green "Confirmed" or amber "Partially Confirmed" look as the Status box that was on the old Order card.
- If SAP sends no status for a line, the order's status is shown instead. If neither has a status, the cell is left blank.
- The column is display-only: nothing new is sent to SAP, and saving, selecting and the other columns are unchanged.

## Technical details
- `src/pages/OrderConfirmation.tsx`: in the table header and rows, render one extra `<th>Status</th>` / `<td>` right after the `OPERATION_SHORT_TEXT`/`LTXA1` column. The cell uses `orderConfirmationStatus(op.SYSTEM_STATUS || orderDetails.SYSTEM_STATUS)` with the existing dot-and-label styling.
- To avoid a second status column, leave any `SYSTEM_STATUS` line column out of the shown columns in this table. Line data and payloads are unchanged.
- If there is no short-text column, put Status after the operation column.
