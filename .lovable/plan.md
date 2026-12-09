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

## Also: send Requisitioner and Tracking Number on Save (Create and Change)
- Each operation line sent to SAP will include `"PREQ_NAME"` (Requisitioner) and `"TRACKINGNO"` (Tracking Number). The values come from the Services popup, or are blank when nothing was entered. This applies to Create Work Order and Change Work Order.
- In Change, a line whose only edit is one of these two values is marked `OP_ACT: "CHANGE"`. Lines that haven't changed stay blank. The other keys and actions stay as they are now.
- Technical: in `sapWorkOrderCreate.ts`, the operation row will add `PREQ_NAME: ext.AFNAM ?? ''` and `TRACKINGNO: ext.BEDNR ?? ''`. In `sapWorkOrderChange.ts`, the built operation row will always set these two keys: the popup value first, then the live SAP value, otherwise blank. This happens before `markItemAction`. The test will check both payloads.
