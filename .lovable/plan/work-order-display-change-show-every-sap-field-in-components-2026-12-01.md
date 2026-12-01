# Work Order Display/Change: show every SAP field in Components and Operations

## What changes
Components currently shows 9 fixed columns, but SAP returns 19 fields per component. After the 9 existing columns, the table will add one column for each extra field in the SAP reply, labelled with the friendly names from your document:
- **Components:** Product Type, Requirement Date, Special Stock, Purchasing Group, Reservation Number, Reservation Item, Purchase Requisition, Requisition Item.
- **Operations:** the same treatment for its extra fields, e.g. Activity Type, Actual Work, Operation Text, Confirmation Number, Operation Value, Duration Unit, Material Group, Purchasing Group, Quantity, Unit, Price, Currency, Price Unit, Contract, Contract Item, Purchase Requisition, Requisition Item.

Values show exactly as SAP sends them; empty values and zero dates stay blank. The extra columns are read-only, so nothing new goes into Save.

## What stays the same
The existing columns, their order and editing; the Services popup; the Create screen (it has no SAP reply, so no extra columns); and everything sent to SAP.

Internal row flags (COM_ACT / OP_ACT / SER_ACT) are not shown, since they are change markers rather than data.

## Technical details
- New helper `extraLiveColumns(rows, knownAliases, hidden)`: collects keys from `liveDetails.COMPONENTS/OPERATIONS` (union across rows, in reply order) that aren't matched by any `COMPONENT_COLUMNS`/`OPERATION_COLUMNS` alias or a configured field key. It excludes `*_ACT` flags and labels them via `workOrderFieldLabel` → `humanizeSapField`.
- `CreateWorkOrder.tsx` (edit/display mode only): render the extra columns after the existing ones as read-only cells using `liveRowCellValue`.
- Add labels for the new keys to `WORK_ORDER_FIELD_LABELS` (SPECIAL_STOCK, EKGRP, RSNUM, RSPOS, BANFN, BNFPO, WORK_ACTUAL, DAUNORE, CALC_KEY, MATKL, MEINS, PREIS, WAERS, PEINH, KONNR, KTPNR, PLANT).
- Test with the uploaded reply: components yield exactly the 8 extra keys above with the right values (RSNUM 76852, RSPOS 1); operations include BANFN 6000034911.
