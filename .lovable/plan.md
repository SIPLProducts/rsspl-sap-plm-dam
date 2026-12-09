# Show Requisitioner, Tracking Number, Operation Qty and unit from SAP (Services popup)

## What changes
In the popup, these four boxes don't read the names SAP uses in the Work Order reply:
- **Requisitioner** reads `AFNAM`, but SAP sends `PREQ_NAME`. The popup will read `PREQ_NAME` too.
- **Tracking Number** reads `BEDNR`, but SAP sends `TRACKINGNO`. The popup will read `TRACKINGNO` too.
- **Operation Qty** comes only from the operation line, so it can't use `OPER_QTY`. When the line's value is blank, the popup will fill it from `OPER_QTY`, for example 1.000.
- **Unit**, the grey box beside Operation Qty, works the same way. When the line's value is blank, it will fill from the operation's `MEINS`, for example AU.

The existing names are checked first. Typed values and the default of 1 in Create and Change still apply. Nothing sent to SAP changes.

## Technical details
- In `OperationExternalDialog.tsx`:
  - `AFNAM` will read `['AFNAM', 'PREQ_NAME']`.
  - `BEDNR` will read `['BEDNR', 'TRACKINGNO']`.
  - In `initial()`, `MENGE` will use `drafts.MENGE ?? (quantity || pickByAliases(sapRow, ['OPER_QTY', 'MENGE']))`, and `MEINS` will do the same with `MEINS`.
- A test will feed in the supplied reply row and check that all four boxes show its values.
