# Work Order list: rename QMNUM column, remove two columns

Scope: the Work Order list table only (the screen in the screenshot). Nothing else changes.

## Changes
1. Column heading **QMNUM** shows as **Notification No.** (values unchanged).
2. Hide the **Material Number** and **Order Quantity** columns from the table.

Data is not removed: SAP replies, filters, charts, navigation, Display/Change screens and all SAP requests stay exactly as they are.

## Technical details
- `src/lib/sapWorkOrders.ts` `buildWorkOrderDisplayFields`: when the field's last key is `QMNUM`, use label `Notification No.` (unless a configured mapping already supplies a non-technical label).
- Same function: skip fields whose key is `MATNR`, or whose label (configured or derived) is `Material Number` / `Order Quantity` (covers whichever SAP key carries the quantity, e.g. `GAMNG`). Display-only filter.
- Add tests in `src/test/sapWorkOrders.test.ts` asserting the QMNUM label and that the two columns are absent while other columns remain.
