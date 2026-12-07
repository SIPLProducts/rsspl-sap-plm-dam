# Put Short Text next to Operation Number

In the Order Confirmation Time confirmation table, move the "Short Text of the Operation" column so it comes right after "Operation Number", in the same row. Every other column keeps its current order, and the values, editing, saving and SAP requests do not change.

## Technical details
- `src/lib/orderConfirmationLines.ts` `buildLineColumns`: after building the column list, take the short-text column (`OPERATION_SHORT_TEXT` / `LTXA1`) out of its place and put it back right after the operation column (`OPERATION` / `VORNR` / `ACTIVITY`). If either column is missing, change nothing. This only affects how the columns are shown.
- Add one test covering the new column order.
