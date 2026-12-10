# Display Order Confirmation: visible row selection

## What changes for the user
- Each confirmation row (e.g. 135629 / 1) gets a round selection button in the first column; operation rows (0010) stay without one.
- Picking a button selects that single record, highlights the row and enables the **Actual Data** button. Clicking anywhere on the row still selects it too.
- Selecting another row moves the selection; searching a new order clears it.

## Unchanged
Order search, table columns and values, the Actual Data screen, and all SAP requests.

## Technical
- `src/pages/OrderConfirmationDisplay.tsx`: replace the empty first `<td>` on line rows with a radio input (`aria-label="Select confirmation <counter>"`, checked from `picked`), stop row-click double handling; header cell stays blank.
- Add a small test: selecting a row's radio enables Actual Data and opens the view with that confirmation.
