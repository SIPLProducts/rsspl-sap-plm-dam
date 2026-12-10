# Work Order Component popup: show SAP's purchasing values

## Cause
The popup for an Item Category N component already knows SAP's names (EKGRP, GL_ACCOUNT, MATL_GROUP, PURCH_ORG, PREQ_NAME, TRACKINGNO), but for each box it stops at the **first** matching name even when that one is empty. So if the reply has an empty `SAKTO`, `AFNAM`, `BEDNR`, `MATKL` or `EKORG` next to the filled `GL_ACCOUNT`, `PREQ_NAME`, `TRACKINGNO`, `MATL_GROUP` or `PURCH_ORG`, the box stays blank. The unit next to Requirement Qty is also empty because components send it as `EINHEIT` (e.g. NOS), which the popup doesn't read.

## Fix (display only, Display and Change)
- In the External Processing popup, each box takes the first SAP name that has a value, skipping empty ones:
  - Purchasing Group ← EKGRP (362)
  - Cost Element ← SAKTO, then COST_ELEMENT, then GL_ACCOUNT (0400003195)
  - Material Group ← MATKL, then MATL_GROUP (ELEC_MCB)
  - Purch. Org. ← EKORG, then PURCH_ORG (3000)
  - Requisitioner ← AFNAM, then PREQ_NAME (Shivaprasad)
  - Tracking Number ← BEDNR, then TRACKINGNO (12345)
  - Requirement Qty unit ← MEINS, then EINHEIT (NOS)
- Components tab: Plant (PLANT) and Movement Type (MOVE_TYPE 261) columns already read these keys; I'll recheck them with a test using the same rule.
- Values you type in the popup still win. Nothing sent to SAP changes.

## Technical details
- `OperationExternalDialog.tsx` `initial()`: replace `pickByAliases` with a non-blank-first lookup (reuse `firstNonBlank` from CreateWorkOrder or a local helper with the same nested fallback); add `EINHEIT` after `MEINS` for the unit.
- Test in `src/test/` with a component row containing empty SAKTO/AFNAM/BEDNR/MATKL/EKORG plus the reply values above, asserting each popup box value and Components Plant/Movement Type cells.
