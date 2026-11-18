# Order Confirmation: Work Order No + Fetch start screen

## What the user will see
1. **Start screen** – opening Order Confirmation shows one compact card: **Work Order Number** box + **Fetch** button (Enter also fetches). The confirmation sections stay hidden until a fetch succeeds.
2. **After Fetch** – an SAP IW42-style **Time confirmation** line-item table for that order, one row per operation, like the screenshots:
   Confirmation, Activity, SubO, Act. Work, Unit, Final / No remaining (F/C/N), Work Ctr, Plant, Activity Type, Posting Date, Pers. No., Rem. Work, Forecast End, Actual Duration, Work Start/Finish Date & Time, Cause, Confirmation text, Operation short text.
   - Columns come from what SAP actually returns in each line, so fields SAP adds later appear on their own; columns SAP never sends are not shown (no made-up values).
   - Order header line above the table: Order number + description (KTEXT), like "210000000316 test for confirmation".
3. **Select a line** – clicking a row fills the existing Confirmation Data section (operation, work centre, plant, text) exactly as the current operation picker does, then the user confirms as today.
4. **Change order** – a "Change order" link returns to the start screen and clears the fetched lines.
5. Errors: blank number blocks Fetch with a message; "no data" from SAP shows "No line items found for order X"; SAP text is shown as-is otherwise.

## Unchanged
- Fetch still uses the same active Order Confirmation Display API and `{ ORDER }` payload; Confirm/Cancel, payloads, validations and success rules unchanged.
- No SAP write happens on Fetch.

## Technical details
- `OrderConfirmation.tsx`: add `stage: 'start' | 'lines'` state; start card owns the order input (bound to `form.AUFNRD`) and calls existing `handleFetchDetails`; move success to `stage='lines'`. Remove the header "Fetch Details" button (replaced by the start card).
- New `src/lib/orderConfirmationLines.ts`: `buildLineColumns(operations)` — known SAP keys (RUECK, ACTIVITY/VORNR, UVORN, ISMNW/WORKHOURS, ARBEH, AUERU, AUSOR/LEKNW, ARBPL, WERKS, LARNT, BUDAT, PERNR, OFMNW, ISDD/ISDZ, IEDD/IEDZ, GRUND, LTXA1 …) in IW42 order with SAP labels, then any other returned scalar keys appended; dates (YYYYMMDD) shown DD.MM.YYYY, X flags as checkboxes (read-only).
- Vitest for column ordering, unknown-key append, and hidden empty columns.
- Not verified against a live SAP order unless the fetch API returns these fields; if it only returns today's limited fields, only those columns show.
