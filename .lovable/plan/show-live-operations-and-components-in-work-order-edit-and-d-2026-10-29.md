# Show live Operations and Components in Work Order Edit and Display

## What is wrong
For the selected order (e.g. 210000000295), SAP's reply already contains the rows:
- OPERATIONS: 10 / TRR / 3750EL / PM01 / 2 persons / H
- COMPONENTS: 10 / 500000450 / Cuplock Verticle... / 1 / NOS

The Edit and Display tables use the Create screen's columns (MATNR, LTXA1, ARBPL, STEUS...). Most of those cells read their value from the screen's "configured rows". In Edit/Display those rows are built from the Change Work Order request, which is one flat record (`material`, `oprttext`, `wek_centr`...) with no OPERATIONS/COMPONENTS lists. So the tables find nothing and show empty cells.

## Fix (display only)
1. In Edit/Display, when a table cell has no configured row value, read it from the selected order's live SAP rows (`OPERATIONS[i]` / `COMPONENTS[i]`), matched by field name, case-insensitively.
2. Show one table row per live SAP row, so orders with several operations/components show all of them.
3. Values you type still take priority over SAP values; untouched cells show SAP's value.

## Not changed
- Save still uses the Change Work Order request and its existing name translation; Create, Release, Completion buttons, lookups and all API settings stay as they are.
- No fixed values: everything comes from the order number you open.

## Technical details
- `CreateWorkOrder.tsx`: `configuredRows(section)` falls back to `liveDetails.OPERATIONS` / `liveDetails.COMPONENTS` in Edit mode when `configuredPayload` has no such array; cell lookups use `pickByAliases` for case-insensitive keys.
- Ensure `operations`/`components` state length matches live rows when `sapRow.Operations` is shorter.
- Add a test: given the uploaded 210000000295 reply, Edit-mode rows expose LTXA1 "TRR", ARBPL "3750EL", MATNR "500000450", EINHEIT "NOS"; and Change payload for Save is unchanged.
- Verify in the preview by opening order 210000000295 in Edit and Display.
