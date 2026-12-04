# Order Confirmation: show only the required columns

## What you will see
The Time confirmation table shows only these columns, in their current order and with their current look:
Operation, Operation Short Text, System Status, Plant, Work Center, Actual Work / Unit, Rem. Work / Unit, Duration / Unit, Final, No Rem, Clr Res, Posting Date, Work Start (date & time), Work Finish (date & time), Reason, Confirmation Text.

All other columns are hidden, for example Earliest/Latest Scheduled Start/End dates, Cumulative Actual Work, Total Actual/Forecast/Planned values, Forecast End, Accounting Indicator, Confirmation Number/Counter, Sub-operation, Planned Work and any extra unknown SAP keys. This means less sideways scrolling.

## Not changed
- Editing, the checkboxes, Actual Data, Save (Mass Create), Cancel Confirmation, and the checks before saving.
- What goes to SAP. Hidden values stay on each line and are still sent exactly as now.

## Technical details
- In `src/lib/orderConfirmationLines.ts`, add an allow-list of the SAP keys behind the kept columns. It covers both Mass Fetch names (OPERATION, OPERATION_SHORT_TEXT, SYSTEM_STATUS, PLANT, WORK_CENTER, ACTUAL_WORK, UNIT, REMAINING_WORK(_UNIT), ACTUAL_DURATION(_UNIT), FINAL_CONFIRMATION, NO_REMAINING_WORK, CLEAR_OPEN_RESERVATIONS, POSTING_DATE, WORK_START/FINISH_DATE/TIME, REASON, CONFIRMATION_TEXT) and the older names (VORNR/ACTIVITY, LTXA1, WERKS, ARBPL, ISMNW/WORKHOURS, ARBEH, OFMNW, OFMNU, AUERU, LEKNW, AUSOR, BUDAT, ISDD/ISDZ, IEDD/IEDZ, GRUND, CONF_TEXT).
- `buildLineColumns` returns only allow-listed columns and stops appending unknown extra keys. Only how the table looks changes, not the line data.
- Update the existing test for `buildLineColumns` if it expects the removed columns.
