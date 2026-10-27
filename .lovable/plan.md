# Calculate Breakdown Duration from SAP on the Notification screen

## What it does
On Create and Edit Notification, Breakdown Duration is filled from SAP's CALCULATE_DOWNTIME API. SAP gets the malfunction start and end date/time. Display stays read-only and makes no calls.

- **When it runs:** automatically, once Breakdown Indicator is ticked and Malfunction Start Date, Start Time, End Date and End Time are all filled. It runs again (with a short pause after typing stops) whenever one of those changes.
- **Result:** Breakdown Duration gets SAP's `DOWNTIME` value (for example 74.50). The unit (`H`) is shown next to the field, as given by SAP.
- **Failure or STATUS not TRUE:** the field keeps its current value and SAP's `MESSAGE` appears under it. No popup, and nothing is saved.
- **Not ticked or missing a date/time:** no call is made.
- **The user can still type a value in Breakdown Duration.** A later SAP recalculation overwrites it only when one of the four date/time inputs changes.

## Payload (built from the saved API card, no hardcoding)
The request uses the saved "CALCULATE_DOWNTIME In Notification" API card's template. Only the values below are replaced with what is on screen; everything else in the template is sent as configured:

| Key | Screen value |
|---|---|
| MSAUS | `X` (Breakdown Indicator) |
| AUSVN | Malfunction Start Date → YYYYMMDD |
| STRMLFNTIME | Malfunction Start Time → HHMMSS |
| ENDMLFNDATE | End of Malfunction Date → YYYYMMDD |
| ENDMLFNTIME | End of Malfunction Time → HHMMSS |

The card is found by its template (`ACTION: FETCH` + `FETCH_TYPE: CALCULATE_DOWNTIME`), and must be Active. If there is no such card, nothing is called and the field works as it does today.

## What stays the same
Create and Change Notification requests, layout, other fields, F4 lookups, actions and popups do not change. Breakdown Duration is still sent in Create/Change the way it is now.

## Technical details
- New `src/lib/sapNotificationDowntime.ts`:
  - `selectDowntimeConfig(configs)`: finds the card by template.
  - `buildDowntimePayload(config, inputs)`: overlays the five keys case-insensitively on the template.
  - `parseDowntimeResult(body)`: succeeds only when `STATUS` is TRUE and `DOWNTIME` is numeric.
  - `fetchDowntime(config, inputs)`: uses the existing `callSapApi` transport through the middleware, with CSRF as required for POST.
- `CreateNotification.tsx` (not in Display mode):
  - A debounced effect watches breakdown, AUSVN, AUZTV (start time), and the ENDMLFNDATE/ENDMLFNTIME and STRMLFNTIME values held in `apiFieldValues`.
  - A request-sequence guard drops stale responses.
  - It writes `DOWNTIME` into `apiFieldValues` under its configured key.
  - Inline helper text appears under the Breakdown Duration input.
- Start time: STRMLFNTIME takes the on-screen Malfunction Start Time (AUZTV) when no separate STRMLFNTIME field is shown.
- Tests in `src/test/sapNotificationDowntime.test.ts` cover payload overlay, date/time formatting, success parsing (74.50), and STATUS-false handling.
