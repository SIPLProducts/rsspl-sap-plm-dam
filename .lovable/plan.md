# Send correct dynamic values in the Change Notification payload

## Goal
When saving an edited notification, send the uploaded `CHANGE` structure (already saved as the active Change Notification PUT body) filled with the values actually shown on the screen for that notification — never the sample values typed into the configuration.

## What is wrong today
The active configuration's body contains example data (e.g. QMTXT "Updated notification", EFFECT "2", LONG_TEXT "Compresser Issue seen", sample QMNUM, EQUNR, PRIOK, and two sample rows each for Items, Tasks, Causes and Activities). Save starts from that body and only overwrites a subset of header fields, so any key the screen does not explicitly set (LONG_TEXT, EFFECT, MALFUNCTION_TPLNR/EQUIPMENT, USER_RESPONSIBLE, DESSTTIME, DESENDTM, ENDMLFNDATE, ENDMLFNTIME, and code-text columns) can be sent with the sample value instead of the notification's own value.

## Changes
1. Treat the configured body as a shape only: keep every key, its casing, order and the `CHANGE` wrapper, but clear sample leaf values before overlaying.
2. Fill each header key from, in order: the user's current screen value, then the selected notification's live SAP value (matched case-insensitively), otherwise blank. QMNUM always comes from the selected notification.
3. Keep the existing rule that blanks configured for display-only fields (TPLNR, INGRP, IWERK, GEWRK, SWERK) stay blank unless the user actually changes them.
4. Build ITEMS, TASK, CAUSE and ACTIVITY only from the rows on screen, using the configured row shape; never send the template's sample rows. Original SAP sort numbers and row metadata are kept.
5. Keep date/time formatting, CSRF, PUT URL, credentials, response handling and every other screen unchanged.

## Verification
- Tests: sample template values never appear in the payload; screen and live values do; untouched display-only blanks preserved; rows come only from the screen.
- Controlled browser Save on Edit, intercepting the PUT (no live SAP write) to confirm the body matches the uploaded structure with the record's real values.

## Technical details
- `src/lib/sapNotificationChange.ts`: add a template "shape" step (blank leaves, single blank row per array) used by `buildChangeNotificationPayload`; leaf fallback to the live row.
- `src/pages/CreateNotification.tsx` `buildChangePayload`: pass `liveNotificationRef.current` as fallback and include LONG_TEXT/EFFECT/malfunction/time keys via existing form state and `apiFieldValues`.
