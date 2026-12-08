# Change Work Order: per-line action keys (Create / Change / Delete / blank)

## What changes
When you Save a Work Order in Change mode, each line in Operations, Components and Services gets its own action marker sent to SAP, matching your sample for order 210000000346:

- **CREATE**: a line you added that SAP did not have.
- **CHANGE**: a line SAP had and you edited.
- **DELETE**: a line SAP had and you removed on screen. It is still sent, marked DELETE, so SAP removes it.
- **Blank**: a line SAP had that you didn't touch.

Today, removed lines are left out of the request (so SAP never deletes them), and every existing service is marked CHANGE even when it wasn't edited. Both get fixed.

The saved Change Work Order setting's sample request is updated to your new layout (header with REVNR, operations with external fields, components with ACTIVITY/PLANT/EKGRP/RSNUM/RSPOS/BANFN/BNFPO, and a SERVICES list). SPECIAL_STOCK is left out because your sample marks it "to be removed". The comments in your sample are not sent.

## Not changed
Create Work Order, Display, header fields, field mappings, the Save check after SAP replies, and all other screens.

## Technical details
- `src/lib/sapWorkOrderChange.ts` `buildItemizedChangePayload`:
  - Operations/Components: after mapping screen rows, append every live SAP row that no screen row matches (by ACTIVITY/VORNR, ITEMNO/POSNR), built from template blanks plus the live values, with the action key set to `DELETE`.
  - Services: mark a line CREATE when it has no live match, CHANGE only when QUANTITY/GROSS_PRICE/CURRENCY/NET_VALUE differ from live (using the same comparison as `markItemAction`), else blank. Append unmatched live services as `DELETE`.
  - Extend `ACT_KEY` to include `SER_ACT`.
- Database: update the active Change Work Order PUT config's `body_template` to the uploaded sample without comments or SPECIAL_STOCK. Endpoint and method stay the same.
- Tests in the existing Work Order change test file: untouched → blank; edited → CHANGE; new → CREATE; removed operation, component and service → DELETE; unedited service → blank.
