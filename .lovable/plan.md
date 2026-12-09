# Operations tab: show Purchase Requisition fields for PM03

## What changes
- In Work Order Create, Change and Display, the Operations table gets two extra columns after Confirmation Number: **Purchase Requisition** and **Requisition Item**.
- The columns appear only when at least one operation row has Control Key **PM03**. For rows with another Control Key, the two cells stay empty.
- When no row uses PM03, the columns are hidden completely, so the table looks exactly as today.
- Both fields are read-only and filled from SAP (Change/Display). On Create they stay empty until SAP assigns them.

## Not changed
SAP requests, field mappings, validations, saving and the other 13 columns stay as they are.

## Technical details
- `workOrderOperationColumns.ts`: add two `readOnly` columns with `pm03Only: true` — Purchase Requisition (`BANFN`, `PREQ_NO`), Requisition Item (`BNFPO`, `PREQ_ITEM`).
- `CreateWorkOrder.tsx`: compute `hasPm03` from each row's displayed Control Key (screen value, then live SAP value, case-insensitive); filter `pm03Only` columns out when false (header and body); per row render the value via `liveRowCellValue` only if that row's key is PM03.
- Update the column-order test (13 by default, 15 with a PM03 row).
