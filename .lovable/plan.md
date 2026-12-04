# Change Work Order: send External Processing and Services fields

Bring the Change Work Order request in line with the new sample payload. Only fields are added. Nothing is removed or renamed.

## What changes
- **Header**: all header keys in the sample (VTEXT, QMNUM, ANLZU, GEWRK, VAWRK, SWERK, BUKRS, GSUZP, REVNR and the others) are sent with the live SAP value, unless the user edited the box. In that case the edited value is sent. Sample values from the saved template are never sent.
- **OPERATIONS**: each row also sends the External Processing popup values for that operation: MATKL, EKGRP, MENGE, MEINS, PREIS, WAERS, PEINH, KONNR, KTPNR. Values come from the popup, then from live SAP, and are left blank if neither has one. DAUNO, DAUNORE, CALC_KEY, VSTTXT, RUECK and OFMNW are filled from live SAP. OP_ACT stays CHANGE for rows already in SAP and CREATE for new rows, as it works today.
- **COMPONENTS**: no change to how rows are built. PLANT, EKGRP, BDTER, ITEM_CAT, RSNUM, RSPOS, BANFN and BNFPO are filled from live SAP, or left blank.
- **SERVICES (new array)**: one row per service line in each operation's External Processing popup. Each row has SER_ACT, ACTIVITY (the operation number), SERVICE_NO, QUANTITY, GROSS_PRICE, CURRENCY and NET_VALUE. SER_ACT is CHANGE when SAP already has that service on that operation, otherwise CREATE. The array is sent only when the saved template has a SERVICES key.

## What stays the same
The screen and its layout, validations, how the Change API is picked, CSRF, success detection, the readback check, and the Create Work Order request.

## Technical details
- `src/lib/sapWorkOrderChange.ts` (`buildItemizedChangePayload`):
  - Add an optional `OperationExternals` to `ChangeScreenValues`.
  - Overlay the external keys onto each operation row, using only keys that exist in the template row.
  - Build `SERVICES` from the template's first row, the same way Create does: blank defaults, then the live SAP row matched by ACTIVITY + SERVICE_NO, then the popup values.
- `src/pages/CreateWorkOrder.tsx` (edit mode only): pass the same `OperationExternals` that Create already collects into the Change builder.
- Add tests in the existing Change payload test file:
  - SERVICES is built with CREATE/CHANGE.
  - External keys appear on operations.
  - Template sample values never leak.
  - A template with no SERVICES key gives an unchanged payload.
