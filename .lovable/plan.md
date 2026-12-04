# Order Confirmation: show only the needed columns

You skipped the question, so I'm keeping the columns from your first three pictures. All other columns are hidden.

## Columns kept (in this order)
Confirmation Number, Confirmation Counter (the current first two columns, still read-only), Operation, Operation Short Text, System Status, Plant, Work Center, Actual Work + Unit, Rem. Work + Unit, Duration + Unit, Final, No Rem, Clr Res, Posting Date, Work Start date + time, Work Finish date + time, Reason, Confirmation Text.

## Columns hidden
Everything else SAP returns, for example Planned Work, Earliest/Latest Scheduled Start/End dates, Scheduled Execution dates, Forecast work/end, Cumulative Actual Work, Total Actual/Planned Duration, Actual Start/End of Operation, Accounting Indicator, and any unknown extra columns.

## Not changed
- Kept columns keep the same labels, editing, checkboxes, date boxes and order.
- Save, Cancel Confirmation, Actual Data and everything sent to SAP stay the same. Hidden values stay on each line and are still sent as before.

## Technical details
- `src/lib/orderConfirmationLines.ts`: add a `TIME_CONFIRMATION_KEYS` allow-list (SAP key aliases: CONFIRMATION_NUMBER/RUECK, CONFIRMATION_COUNTER, OPERATION/VORNR/ACTIVITY, OPERATION_SHORT_TEXT/LTXA1, SYSTEM_STATUS, PLANT/WERKS, WORK_CENTER/ARBPL, ACTUAL_WORK/ISMNW/WORKHOURS, UNIT/ARBEH, REMAINING_WORK/OFMNW, REMAINING_WORK_UNIT/OFMNU, ACTUAL_DURATION(+_UNIT), FINAL_CONFIRMATION/AUERU, NO_REMAINING_WORK/LEKNW, CLEAR_OPEN_RESERVATIONS/AUSOR, POSTING_DATE/BUDAT, WORK_START_DATE/TIME, ISDD/ISDZ, WORK_FINISH_DATE/TIME, IEDD/IEDZ, REASON/GRUND, CONFIRMATION_TEXT/CONF_TEXT), and have `buildLineColumns` drop known keys outside it and stop appending unknown extras.
- Display only: `lineColumns` is used only for the table header and cells, so line data and payloads are untouched.
- Add a test: given a Mass Fetch line, hidden keys (e.g. LATEST_END_DATE, TOTAL_ACTUAL_DURATION) are not columns and kept keys are.
