# Fix: Person Responsible (inspk) and Inspection Date (datan) still sent empty

## Root cause (reproduced)
I ran your saved CHANGE template through the same steps the Change screen uses on Save. The values you type are added correctly. But the request also carries a second, blank copy of the same fields with capital-letter names (`INSPK` / `DATAN`), which come from the other screen values. When the request is matched to your template, which uses lowercase `inspk` / `datan`, both copies land on the same field and the blank copy is applied last. Your typed values get overwritten with empty text.

Postman and API Settings send your template directly, so they never hit this step. That's why they work.

## Fix
1. When the Change request is built, remove every other spelling of `inspk`, `datan` and `qmnam` before adding the values from the boxes, so only one copy is left: what's on screen.
2. Keep your template's spelling (lowercase), the 12-character limit on Person Responsible, and the YYYYMMDD date format.
3. Add a check that uses your template and a blank capital-letter copy, and confirms typed values such as `vinaykumara` and 03.12.2026 reach SAP as `inspk` = `vinaykumara` and `datan` = `20261203`.

## Not changed
All other fields, Items/Causes/Tasks/Activities, validations, CSRF, the SAP success check (STATUS=TRUE), API Settings and the other API connections.

## Technical details
- `src/pages/CreateNotification.tsx` `buildChangePayload`: before the inspection/qmnam block, strip keys whose `toLowerCase()` is `inspk`/`datan`/`qmnam` from the merged `shape`/`liveFill`/`screenEdits`/`apiFieldValues` object, so `overlayConfigured`'s case-insensitive, key-order-dependent matching can't let a later blank variant win.
- New test in `src/lib/` reproducing the duplicate-casing overwrite with `CHANGE_pasted-7.json`'s structure.
