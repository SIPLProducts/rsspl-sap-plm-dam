# Update Work Order Create payload to the new SAP format

## Goal
When you click Save on Work Order Create, the request sent to SAP matches the new sample you uploaded (header + OPERATIONS + COMPONENTS + SERVICES). Screens, buttons, checks and other Work Order APIs stay the same.

## What changes in the request
**Header**: adds VTEXT and REVNR. Company Code (BUKRS) and the other existing header fields are still filled from the screen.

**OPERATIONS** (one per operation row): adds OP_ACT="CREATE", plus control key, duration (DAUNO/DAUNORE), CALC_KEY, and the External Processing popup values: Material Group (MATKL), Purchasing Group (EKGRP), Operation Qty (MENGE), unit (MEINS), Price (PREIS), currency (WAERS), Per (PEINH), and contract (KONNR/KTPNR).

**COMPONENTS** (one per component row): adds COM_ACT="CREATE", ACTIVITY (the operation the component belongs to), PLANT, EKGRP, SPECIAL_STOCK, BDTER (requirement date), and empty RSNUM/RSPOS/BANFN/BNFPO.

**SERVICES** (new): one row for each service line filled in the External Processing popup: SER_ACT="CREATE", ACTIVITY (its operation number), SERVICE_NO, QUANTITY, GROSS_PRICE, CURRENCY, NET_VALUE. Blank service lines are not sent.

## Rules kept
- Values shown on screen are sent as shown; blank boxes are sent blank, never filled with sample values.
- Keys present in the API Settings template that the screen doesn't fill are still sent.
- Operation and item numbers are sent padded to 4 digits ("0010") as in the sample.
- Success detection, the order number message, Change/Release/Display APIs are unchanged.

## Technical details
- `src/lib/sapWorkOrderCreate.ts`: update `CREATE_WORK_ORDER_SAMPLE_PAYLOAD` to the uploaded JSON; extend `mergeRows` mappers for OPERATIONS/COMPONENTS; add SERVICES built from each operation's external draft (`SERVICES` JSON string from `OperationExternalDialog`) and its fields; normalize SERVICES like the other arrays; include SERVICES in `getConfiguredWorkOrderFields` skip list.
- `src/pages/CreateWorkOrder.tsx`: pass the operation external drafts into `buildCreateWorkOrderPayload` (no UI changes).
- Add a test using the uploaded sample to assert the produced payload keys/values for OPERATIONS, COMPONENTS and SERVICES.
