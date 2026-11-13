# Fix Breakdown Duration not calculating on the Notification screen

## What you see
In Edit Notification > Malfunction Data, the start and end date/time boxes are filled, but Breakdown Duration stays at 0 with the red message "Enter malfunction start date/time and end date/time." The same request works in API Settings (SAP returns 74.5 H).

## Likely cause (confirmed in step 1)
That red message comes from SAP, so the request reaches SAP. It means at least one of the four values SAP gets is blank or out of date. The screen reads those values in a different way from how it shows them:
- **Start time:** the screen shows the combined Malfunction Start Time box, but the calculation uses a separate start time that is hidden on screen. That hidden value can be empty or stale in Edit.
- **End date/time:** the calculation only looks for two fixed SAP field names. If the End of Malfunction boxes are tied to a different field name in your API settings, the values you see are never sent.

## Fix
1. Capture the exact request the screen sends, to confirm which value is blank before changing anything.
2. Send the start date and time exactly as shown in the Start date card.
3. Send the end date and time from the same fields the End card displays, whatever their SAP name, using the existing date and time matching rules.
4. Keep everything else as it is: the API selection, the payload layout from API Settings, the rule that Edit does not recalculate until you change a value, the result mapping (DOWNTIME, UNIT), Save, validations and the other APIs.

## Check
- Add a test: when the visible start and end values are filled under any configured field names, the request carries all four values in SAP format (`YYYYMMDD` / `HHMMSS`). When one is blank, no request is sent.
- Open the notification in the preview, change the end time, and confirm Breakdown Duration and Unit fill in from SAP.

## Technical details
- `CreateNotification.tsx` `downtimeInputs`: `startTime` currently prefers hidden `STRMLFNTIME` over `malfuncStartTime`. Switch to `malfuncStartTime` first. Resolve end date and time keys through the `notificationFieldGroups` helpers (`isMalfunctionEndDate` and the end-time matcher) applied to the rendered fields, instead of the fixed `ENDMLFNDATE`/`ENDMLFENDATE`/`ENDMLFNTIME` keys.
- No changes to `sapNotificationDowntime.ts` payload building or parsing.
