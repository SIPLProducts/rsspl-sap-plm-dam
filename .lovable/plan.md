# Make Work Order Create show the same Operations and Components columns as Change and Display

## Cause
The Operations and Components tables have a fixed set of columns in all three screens. Change and Display then add an extra column for every other field the SAP order reply sends back, such as dates, confirmation data or costing fields. Create has no SAP order to read, so it shows only the fixed columns.

## Change
- On Create, add the same extra columns. The column list comes from the field names in the Operations and Components rows of the active Change Work Order setup in API Settings, which match the fields the Change screen shows. The list skips names already used by the fixed columns or hidden on purpose.
- On Create, these extra columns are blank and read-only, just as they are read-only on Change and Display. SAP fills them in after the order is created.
- Change and Display stay as they are: their extra columns still come from the live SAP reply.

## Expected extra columns (from your SAP reply)
- Operations: Activity Type (LARNT), Material Group (MATKL), Purchasing Group (EKGRP), Quantity (MENGE), Unit (MEINS), Price (PREIS), Currency (WAERS), Price Unit (PEINH), Agreement (KONNR), Agreement Item (KTPNR)
- Components: Special Stock, Purchasing Group (EKGRP), Reservation (RSNUM/RSPOS), Purchase Requisition (BANFN/BNFPO)

## Unchanged
- What Create sends to SAP, required fields and checks, the Add and Remove row buttons, F4 lookups, Component Fetch, and the Change and Display screens.

## Technical details
- `CreateWorkOrder.tsx`: when not in edit mode, `extraOperationKeys` and `extraComponentKeys` use the row keys from the Change PUT config's body template (`OPERATIONS[0]` and `COMPONENTS[0]`), minus fixed-column aliases, `HIDDEN_*_KEYS` and row flags (`OP_ACT`, `COM_ACT`). The cells keep their current read-only rendering, and the value becomes '' when there is no live row.
- Put the key derivation in a small helper and add a unit test. Do not change the request builders.
