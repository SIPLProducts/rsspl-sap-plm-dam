# Components tab: show only the screenshot fields

Applies to Work Order Create, Change and Display.

## Columns, in this order
Item, Component, Description, Reqmt Qty, UM, IC, SLoc, Plnt, Operation No. *, (blank column, kept for the row's existing action/delete control), Reservation Number, Reservation Item, Purchase Requisition, Requisition Item.

- The first nine stay exactly as they work today (editable where they are now).
- The four new ones are locked (can't be typed in). On Change and Display they fill from SAP; on Create they stay empty.
- Every other column that currently appears (extra SAP columns added automatically from the reply or template) is removed from view.

## Not changed
What is sent to SAP, field mappings, line actions (CREATE/CHANGE/DELETE), the Operation No. required check, and Component Fetch all stay the same. Hidden fields keep their values in the request.

## Technical details
- `workOrderComponentColumns.ts`: append read-only columns Reservation Number (`RSNUM`, `RESERV_NO`), Reservation Item (`RSPOS`, `RES_ITEM`), Purchase Requisition (`BANFN`, `PREQ_NO`), Requisition Item (`BNFPO`, `PREQ_ITEM`).
- `CreateWorkOrder.tsx`: set `extraComponentKeys` to `[]`; render read-only component columns as locked inputs from `liveRowCellValue(liveRows(liveDetails,'COMPONENTS')[idx], aliases)` in edit mode (same pattern as Operations' read-only columns). Place the row action cell where the screenshot's blank column is.
- Add/update a column-order test asserting the 13 labels in order.
