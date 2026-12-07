# Calendar picker on all Work Order date fields

## What I found
On Work Order Create/Change, only Basic Start Date, Basic Finish Date and Notif. date open a calendar. Malf.Start, MalfEnd, Required start and Required end are plain text boxes, because their SAP setup doesn't mark them as dates. That's why your screenshot shows the browser's old typed entries (31-10-2026, 2026-12-04) instead of a calendar.

## Fix
- Malf.Start, MalfEnd, Required start and Required end get the same calendar picker as Basic Start Date: same look, and you can pick a date or type one.
- Dates you pick are sent to SAP in the same format as Basic Start Date (YYYYMMDD). Dates loaded from SAP display correctly in either SAP format.
- The breakdown auto-fill of today's date and time, the required-field checks, time fields, the Display screen (read-only) and everything else stay the same.

## Technical details
- `src/pages/CreateWorkOrder.tsx` `fieldInputType`: besides `GSTRP/GLTRP/BDTER`, treat `AUSVN, STRMLFNDATE, AUSBS, ENDMLFNDATE, STRMN, DESSTDATE, LTRMN, DESENDDATE, QMDAT, NOTIF_DATE` as `date`, case-insensitive. The existing `displayFieldValue`/`normalizedFieldValue` already convert between YYYYMMDD and the picker's format.
- Check with Playwright at 889x529 on Work Order Create: each of these fields opens a calendar, accepts a pick, and the value shows.
