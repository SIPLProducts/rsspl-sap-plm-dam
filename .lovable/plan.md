## Goal
On Save in Create PR (ME51N), call the SAP **"Create PR"** API (configured in API Settings) using the exact payload format you shared, parse the response, and show the created PR number.

## Payload mapping (form → SAP)

Header (sent once):
- `BSART` ← Document Type dropdown (e.g. `VNB`)

Items (one per Item Overview row):
- `BNFPO` ← Item number (numeric string, e.g. `"10"`, `"20"`)
- `MATNR` ← Material No.
- `MENGE` ← Quantity
- `WERKS` ← Plant header (`"1710"`)
- `EKGRP` ← Purch. Group dropdown (e.g. `"001"`)
- `PREIS` ← Price
- `WAERS` ← Currency (e.g. `"USD"`)

Final body:
```
{ "BSART": "VNB", "ITEM": [ { BNFPO, MATNR, MENGE, WERKS, EKGRP, PREIS, WAERS }, ... ] }
```
All values stringified to match the sample exactly.

## Response handling
Expected (array):
```
[ { "MSGTXT": "Purchase requisition number 6000000173 created", "NUMBER": "200" } ]
```
- `NUMBER === "200"` → success toast `"PR 6000000173 created"` (number extracted from `MSGTXT` via regex `/(\d{6,})/`), then navigate to `/purchase-requisition`.
- Otherwise → error toast with `MSGTXT`.

## Technical changes

1. **New** `src/lib/sapPurchaseRequisitionCreate.ts` (mirrors `sapNotificationCreate.ts`):
   - `buildCreatePRPayload(header, items)`
   - `extractCreatedPRNumber(body)` and `getSapCreatePRBusinessResult(body)`
   - `callCreatePR(config, payload)` → uses `callSapViaProxy` with method forced to `POST` (CSRF + proxy already handled centrally).

2. **Edit** `src/pages/InventoryPages.tsx` → `CreatePurchaseRequisition`:
   - Convert form to controlled state: `bsart`, `items[]` with `{ BNFPO, MATNR, MENGE, WERKS:'1710', EKGRP:'001', PREIS, WAERS:'USD' }`.
   - Save handler:
     - `findActiveConfig('Create PR', 'POST')` (matches the API name you saved).
     - If no config found → error toast prompting to activate the API in Settings.
     - Else `callCreatePR(config, payload)` and route the result through the toast/navigate logic above.
   - Keep Plant locked to `1710` and Purch. Group default `001`.

No DB / migration changes.
