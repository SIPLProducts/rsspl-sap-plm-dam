# Update Change Work Order request to the new SAP format

## What changes
Save on the Work Order Change screen will send the new request shape you saved in API Settings (Change Work Order body template):

- **Header** with SAP names: AUFNR, AUART, KTEXT, PRIOK, QMNUM, TPLNR, EQUNR, INGPR, IWERK, ANLZU, GEWRK, VAPLZ, VAWRK, ILART, SWERK, GSTRP, GLTRP, KOSTL, BUKRS, GSUZP.
- **OPERATIONS** list: one row per operation on the screen (LARNT, ARBPL, WERKS, STEUS, LTXA1, ANZZL, ARBEH, ACTIVITY, WORKHOURS, DAUNO, VSTTXT, RUECK, OFMNW) with `OP_ACT`:
  - `CHANGE` for operations that already exist in SAP
  - `CREATE` for operations added on the screen
- **COMPONENTS** list: one row per component (ITEMNO, MATNR, LGORT, MENGE, PRODUCTTYPE, ITEM_CAT, MATXT, EINHEIT, BDTER, OPER_NO) with `COM_ACT` `CHANGE` (existing) or `CREATE` (new).

Values come from: what the user changed on screen first, then the live SAP order, then the template's own blanks. The template's sample values (e.g. "Maintenance Test", 500000450) are never sent for empty boxes. Number formats follow the template (e.g. ANZZL, GEWRK sent as numbers where the template has numbers). Dates are sent as YYYYMMDD.

## What stays the same
Screen layout, fields, validations, Save button, success/error popups, the readback check after Save, and every other Work Order API (Release, TECO, Business Complete, Create, Display).

## Technical details
- `src/lib/sapWorkOrderChange.ts`:
  - `isChangeWorkOrderTemplate` also accepts the new shape (top-level `AUFNR` plus `OPERATIONS`/`COMPONENTS`, no ACTION wrapper) besides the old `number` row, so the existing config is still picked.
  - New builder branch for the new shape: header overlay by SAP keys; arrays built from `screen.Operations`/`screen.Components` using the first template row as the key set (no keys added); `OP_ACT`/`COM_ACT` = CHANGE when the row exists in the live SAP reply (matched by ACTIVITY / ITEMNO), else CREATE; ACTIVITY/ITEMNO/OPER_NO kept as in template (unpadded "10").
  - User edits (already keyed by SAP names) apply directly; old lowercase alias path kept for old-shaped templates.
  - Readback check reads header keys from the new shape too.
- Tests in `src/test/` for: new config detected, CHANGE vs CREATE flags, no sample values leaking, old template still works.
