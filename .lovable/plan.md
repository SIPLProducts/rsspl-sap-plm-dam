# Work Order Components tab: show only the required columns

## What changes
The Components table on Create, Edit and Display will show only these columns, in this order:

1. Item
2. Component
3. Description
4. Reqmt Qty
5. UM (Unit of Measure: EA, KG, M, ...)
6. IC (Item Category: L/N)
7. SLoc (Storage Location)
8. Plnt
9. OpAc
10. Reservation no. (read-only, filled from SAP when available)
11. PR NO (read-only, filled from SAP when available)

These columns are removed from the screen: Lo..., S... (Special stock), Batch, Proc. Cat., and any extra configured fields that currently get appended at the end.

## What stays the same
- Hidden fields keep their configured or SAP values and are still sent to SAP unchanged.
- Create/Change payloads, F4 lookups, edits and row add/remove behave exactly as now.

## Technical details
- `src/components/work-orders/workOrderComponentColumns.ts`: update `COMPONENT_COLUMNS` to the list above (add Reservation no. aliases `RSNUM`/`RESERVATION`, PR NO aliases `BANFN`/`PREQ_NO`/`PR_NO`, both flagged read-only); stop appending unmatched fields to the visible columns (they remain in the row data/template).
- `CreateWorkOrder.tsx`: render read-only flagged columns as plain text; no payload code touched.
- Update `src/test/workOrderComponentColumns.test.ts` for the new order and the hidden extras.
