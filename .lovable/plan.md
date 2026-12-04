# Fix Technical Inspector (inspk) and Date (datan) in Change Notification

## Problem found
On Save, the request is built from several copies of the same field: the saved template copy, the live SAP value (`INSPK`/`DATAN`), and the screen value (`inspk`/`datan`). The final step keeps "the last non-blank copy". So:
- If you clear Person Responsible or the date, the old SAP value is sent instead of the blank.
- Other copies (uppercase, from template or live data) can override the screen value depending on order.

## Fix
1. Treat the screen boxes as the only source for `inspk` and `datan` on Save: whatever is shown (including blank) is what SAP receives.
2. Before building the request, drop any other case-variant copies (`INSPK`, `DATAN`, etc.) so they cannot override the screen value.
3. Keep: 12-character cap on `inspk`, `datan` sent as YYYYMMDD, key spelling taken from your saved template, notification-number matching that ignores leading zeros.
4. Box shows live SAP value on open; once typed, the typed value is used every save (also after a save + reload).

## Not changed
Reported By (`qmnam`), other header fields, Items/Causes/Tasks/Activities, CSRF, success checks, UI layout.

## Technical details
- `src/pages/CreateNotification.tsx`: compute final inspk/datan from the value the Dates section displays; strip case-variant keys from `liveFill`/`screenEdits`/`apiFieldValues`.
- `src/lib/sapNotificationChange.ts` `shapeChangeNotificationPayload`: for `inspk`/`datan`, use the lowercase screen key exactly (blank allowed) instead of "last non-blank".
- Tests: typed value wins over live value; cleared value sends blank; date `2026-12-04` → `20261204`; INSPK truncated to 12.

## Checked against your template
Your template uses lowercase `inspk` ("TECHNICAL INSPECTOR") and `datan` ("20261203") inside `CHANGE`. These sample values will never be sent; SAP gets exactly the screen values under these same lowercase names.
