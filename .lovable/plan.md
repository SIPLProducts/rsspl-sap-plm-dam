# Order Confirmation: show the selected line's details (IW41 layout)

## Goal
As in SAP IW42, the user selects a line in the **Time confirmation** table and clicks a new **Actual Data** button above the table. An "Actual Data" window then opens and fills with that line's values from the Mass Fetch reply. The window follows the SAP IW41 "Enter PM Order Confirmation: Actual Data" layout in the reference screenshot.

## What the user will see
1. **Line selection**: each row gets a radio button (one line at a time). Clicking the row also selects it. The selected row is highlighted. The existing tick boxes for **Cancel Confirmation** stay as they are.
1a. **Actual Data button** in the Time confirmation toolbar: disabled until a line is selected. Clicking it opens the window. Double-clicking a row does the same. The window has Previous/Next arrows to step through lines, like SAP, plus Close.
2. **Selected line header**: Order + order text, Oper./Act. + operation short text, System Status.
3. **Confirmation Data**: Confirmation, Work Center / Plant, Personnel no., Wage type, Actual Work + unit, Activity Type, Posting Date, Final Confirmation / No Remaining Work / Clear Open Reservations, Accounting Indicator, Remaining Work + unit, Actual Duration + unit, Work Start date/time, Work Finish date/time, Forecast End date/time, Reason, Confirmation text.
4. **Total Confirmation Data** (read-only): Cumulative Actual Work, Actual Duration, Forecast Work, Planned Duration, Actual Start and Actual End date/time.
5. Boxes SAP left empty stay blank. Nothing is filled with sample data.
6. If nothing is selected, the button tells you to select a line first.

## Editing and Save
- The editable boxes in the window are the same values as that row's cells. Changing one updates the table, and changing the table updates the window.
- **Save** still sends every line in CONFIRMATIONS through MASS_CREATE. The request contract stays the same. **Cancel Confirmation** still uses the ticked lines.
- Confirmation number, counter and every Total field are read-only.

## Not changed
Fetch, the Save and Cancel API calls and their payloads, the success checks, API Settings, and the other screens.

## Note
Earlier you asked to remove the "Confirmation Data" section. This window brings it back, but only for the selected line and only with live SAP values, to match the new reference.

## Technical details
- New `src/lib/orderConfirmationDetailLayout.ts`: maps panel slots to Mass Fetch keys, with older-key fallbacks (e.g. Work Center = WORK_CENTER|ARBPL, Actual Work = ACTUAL_WORK|ISMNW|WORKHOURS, Posting = POSTING_DATE|BUDAT). A slot is shown only when the selected row has one of its keys. Unmatched scalar keys go to an "Additional" group so no returned field is lost.
- New `OrderConfirmationActualDataDialog.tsx` (shadcn Dialog): renders the sections for the line at `selectedIndex`, with prev/next. Edits call the existing `updateLine(index, key, value)`. Dates and units reuse `lineDateToInput`/`inputToLineDate`/`formatLineCell`.
- `OrderConfirmation.tsx`: add `selectedIndex` state, reset it after fetch and on "Change order", add a radio column, the Actual Data button, and open the dialog on row double-click. `pickOperation` keeps its current form-sync behavior.
- Add a unit test for the key-fallback mapping and the blank-value handling.
