# Fix: Work Order Edit screen changes are not sent to SAP

## What I found
I opened order 210000000295 in the preview, changed several boxes, pressed Save and caught the request before it reached SAP (nothing was written).

- SAP is reachable and the Save request goes out correctly — same address, method and shape as the API Settings test.
- But most of what you type is **not in the request**. SAP gets the order's old values, says "updated successfully", and nothing changes.

| Box changed on screen | Typed | Sent to SAP |
|---|---|---|
| Description | TEIWE EDITED | TEIWE 1234 (old) |
| Planner Group | ELE | OPR (old) |
| Ctrl key | PM02 | PM01 (old) |
| Number (persons) | 3 | 2 (old) |
| Priority | 2 | 2 (sent) |
| Work Center (operation) | 3750EL | 3750EL (sent) |

## Root cause
The Edit screen uses the Create screen's layout. Create names fields with SAP's own names (`KTEXT`, `INGPR`, `STEUS`, `ANZZL`...). The Change Work Order API uses different names for the same data (`text`, `plngrp`, `steus`, `nmbrper`...). The screen only pairs boxes whose names are identical (like `PRIOK` / `priok`). Every other box is treated as "display only", so edits stay on screen and never reach the request.

## Fix
1. Add one name-pairing table between Create field names and Change Work Order field names (for example `KTEXT` to `text`, `INGPR` to `plngrp`, `AUFNR` to `number`, `VAPLZ`/`GEWRK` to `mwrk_cent`, `IWERK` to `plant`, `EQUNR` to `equipmet`, `TPLNR` to `funct_loc`, `ARBPL` to `wek_centr`, `LTXA1` to `oprttext`, `ANZZL` to `nmbrper`/`anzzl`, `STEUS` to `steus`, `MATNR` to `material`, `MENGE` to `req_quan`, `LGORT` to `str_loc`, and so on).
2. Use it so Edit-screen boxes are linked to their Change field, and on Save put **only the boxes you actually changed** on top of the order's live SAP values. It only fills fields that already exist in your saved Change Work Order request — no new fields, no fixed values.
3. Leave everything else as is: the request shape that matches your Postman and API Settings test, number fields sent as numbers, Create, Display, Release, the completion buttons, and the rule that Save never resends by itself.

## Verification
- A new check that reproduces the table above: edit Description, Planner Group, Ctrl key and Number, then confirm the request carries the new values and all untouched fields keep the order's live values.
- Re-run the existing Work Order Save checks.
- Repeat the preview run with the request caught before SAP (no real write) and confirm the edited values appear in it.

## Technical details
- `src/components/work-orders/workOrderEditLayout.ts`: `alignEditFieldsToCreate` matches by alias table as well as identical key, and across sections because the Change template is a single flat row.
- `src/lib/sapWorkOrderChange.ts`: `buildChangeWorkOrderPayload` accepts an `Edits` map (Create-key to value, touched fields only) applied last through the alias table via `setConfiguredKey` (existing keys only, numeric coercion kept).
- `src/pages/CreateWorkOrder.tsx` `handleSave`: collect touched header drafts (`uiFields`, `hydrationOverlays`) and touched first-row operation/component values and pass them as `Edits`.
- New test `src/test/WorkOrderChangeEdits.test.ts`.
