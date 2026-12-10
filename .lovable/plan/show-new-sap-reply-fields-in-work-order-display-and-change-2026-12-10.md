# Show new SAP reply fields in Work Order Display and Change

## Already shown (no change)
- CONF_NO (Operations "Confirmation Number"), PLANT (Components "Plnt"), EKGRP, GL_ACCOUNT, PREQ_NAME, TRACKINGNO (Component External Processing popup), BUKRS, KOKRS, RESPCCTR, PRCTR.

## Add
**Component External Processing popup** (opens for Item Category N)
- Material Group also reads `MATL_GROUP`.
- Purch. Org also reads `PURCH_ORG`.

**Components tab**
- New read-only column "Movement Type" reading `MOVE_TYPE`, after Plnt.

**Additional tab → Organization** (description boxes beside each code)
- Company Code text reads `BUKRS_DESC`; Controlling Area `KOKRS_DESC`; Responsible CCtr `RESPCCTR_DESC`; Profit Center `PRCTR_DESC`; Object Class `OBJCLS_DESC`.
- New read-only rows: Process Group (`PROCESS_GROUP`) and Main Plant (`MAIN_PLANT`, text `MAIN_PLT_DESC`).

## Not changed
- Existing names stay first in every alias list; nothing sent to SAP on Create or Change changes; new boxes are read-only.

## Technical details
- `OperationExternalDialog.tsx`: append aliases to `MATKL`/`EKORG`.
- `workOrderComponentColumns.ts`: add `{ label: 'Movement Type', aliases: ['MOVE_TYPE','BWART'], readOnly: true }` (readOnly columns never bind to payload fields).
- `workOrderPresentation.ts` `sap-organization`: append `*_DESC` textAliases, add two slots.
- Add a small test feeding the supplied reply and asserting each value appears.
