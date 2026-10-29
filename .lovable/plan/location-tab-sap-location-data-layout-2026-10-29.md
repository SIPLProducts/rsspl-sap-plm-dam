# Location tab — SAP Location Data layout

Rebuild the Location tab on Create and Edit Work Order to match SAP's "Location Data" screen, using the same row style already used on the Additional Data tab.

## Location data (one column, label left, box right)
- MaintPlant — code box + plant name text beside it
- Location — small box
- Room — small box
- Plant Section — very small box
- Work center — code box + work center description beside it
- ABC Indicator — very small box + ABC text beside it (e.g. "High Critical")
- Sort Field — wide box

## Account assignment
- Company Code — code box + company name + city text beside it
- Asset — box, "/", Sub-number box (one row, like SAP)
- Business Area — small box
- Cost Center — code box + cost center text, then "CO Area" small box on the same row
- WBS Element — medium box

## Behaviour
- Labels show SAP names (no raw keys like SWERK, BUKRS, KOSTL).
- Every box can be typed into. Description boxes fill from SAP's data when it sends them.
- Fields in the Work Order API settings are sent to SAP exactly as today; boxes with no matching API field stay on screen only and are not saved.
- No change to Save, validation, lookups or other tabs. Display mode stays read-only.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts`: convert `sap-location` and `sap-account` sections to `layout: 'sap-rows'` with sized slots, `textAliases` (e.g. `NAME1`/`SWERK_TXT`, `KTEXT`, `ABCTX`, `BUTXT`/`ORT01`, `KOSTL_TXT`), `pairAliases: ['ANLUN']` for Asset, and a same-row CO Area slot (extend slot with optional `inlineAliases`/`inlineLabel` rendered by the existing sap-rows renderer in `CreateWorkOrder.tsx`).
- Add a small check that the Location tab labels and order match SAP.
