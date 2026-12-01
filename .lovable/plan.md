# Work Order: show friendly field names instead of SAP keys

## What changes
On Work Order Create, Change and Display, boxes and table columns that currently show raw SAP codes (e.g. "Tplnr", "Ingpr", "Gstrp", "Priok", "Qmnum", "Iwerk") will show the descriptions from your API document:

| SAP key | Shown as |
|---|---|
| ORDER / AUFNR | Order Number |
| TXT04 | System Status Code |
| STATUS | Detailed Order Processing Status |
| AUART | Order Type |
| KTEXT | Order Short Text / Description |
| PRIOK | Priority |
| QMNUM | Notification Number |
| TPLNR | Functional Location |
| EQUNR | Equipment Number |
| INGPR | Planner Group |
| IWERK | Maintenance Planning Plant |
| ANLZU | System Condition |
| GEWRK | Main Work Center |
| VAPLZ | Main Work Center / Work Center |
| VAWRK | Work Center Plant |
| ILART | Maintenance Activity Type |
| LARNT | Activity Type |
| SWERK | Maintenance Plant |
| GSTRP / GLTRP | Basic Start Date / Basic Finish Date |
| KOSTL | Cost Center |
| BUKRS | Company Code |
| GSUZP | Basic Start Time |
| ARBPL, WERKS, STEUS, LTXA1, ANZZL, ARBEH | Work Center, Plant, Control Key, Operation Short Text, Number of Persons, Work Unit |
| ACTIVITY, WORKHOURS, DAUNO, VSTTXT, RUECK, OFMNW | Activity / Operation Number, Work Hours, Duration, Operation Text, Confirmation Number, Operation Value |
| ITEMNO, MATNR, LGORT, MENGE, PRODUCTTYPE, ITEM_CAT, MATXT, EINHEIT, BDTER | Component Item Number, Material Number, Storage Location, Component Quantity, Product Type, Item Category, Material Description, Unit of Measure, Requirement Date |

Keys not in the document keep their current label. A custom name you typed in API Settings still wins, unless it's just the raw key itself.

## What stays the same
SAP keys, request/response payloads, field order, validations, lookups and every other screen are unchanged — only the visible text changes.

## Technical details
- Add a `WORK_ORDER_FIELD_LABELS` map (above) in `src/lib/sapFieldLabels.ts` with `workOrderFieldLabel(key)`.
- In `src/lib/sapWorkOrderCreate.ts`, `readableFieldName` uses that map first; `uiFieldName` is used only when it differs from the key (case-insensitive).
- Add `src/lib/workOrderFieldLabels.test.ts` checking a few mappings (TPLNR, INGPR, GSTRP) and that the field `key`/`path` remain the raw SAP key.
