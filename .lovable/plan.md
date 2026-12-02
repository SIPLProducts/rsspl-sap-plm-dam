# Order Confirmation: show the selected line's details (IW41 layout)

## Goal
When a user clicks a line in the **Time confirmation** table, a details panel below the table fills with that line's values from the Mass Fetch reply. The panel follows the SAP IW41 "Enter PM Order Confirmation: Actual Data" layout in the reference screenshot.

## What the user will see
1. **Line selection**: each row gets a radio button (one line at a time). Clicking the row also selects it. The selected row is highlighted. The existing tick boxes for **Cancel Confirmation** stay as they are.
2. **Selected line header**: Order + order text, Oper./Act. + operation short text, System Status.
3. **Confirmation Data**: Confirmation, Work Center / Plant, Personnel no., Wage type, Actual Work + unit, Activity Type, Posting Date, Final Confirmation / No Remaining Work / Clear Open Reservations, Accounting Indicator, Remaining Work + unit, Actual Duration + unit, Work Start date/time, Work Finish date/time, Forecast End date/time, Reason, Confirmation text.
4. **Total Confirmation Data** (read-only): Cumulative Actual Work, Actual Duration, Forecast Work, Planned Duration, Actual Start and Actual End date/time.
5. Boxes SAP left empty stay blank. Nothing is filled with sample data.
6. The first line is selected automatically after Fetch, so the panel is never empty.

## Editing and Save
- The editable boxes in the panel are the same values as that row's cells. Changing one updates the table, and changing the table updates the panel.
- **Save** still sends every line in CONFIRMATIONS through MASS_CREATE. The request contract stays the same. **Cancel Confirmation** still uses the ticked lines.
- Confirmation number, counter and every Total field are read-only.

## Not changed
Fetch, the Save and Cancel API calls and their payloads, the success checks, API Settings, and the other screens.

## Note
Earlier you asked to remove the "Confirmation Data" section. This panel brings it back, but only for the selected line and only with live SAP values, to match the new reference.

## Technical details
- New `src/lib/orderConfirmationDetailLayout.ts`: maps panel slots to Mass Fetch keys, with older-key fallbacks (e.g. Work Center = WORK_CENTER|ARBPL, Actual Work = ACTUAL_WORK|ISMNW|WORKHOURS, Posting = POSTING_DATE|BUDAT). A slot is shown only when the selected row has one of its keys. Unmatched scalar keys go to an "Additional" group so no returned field is lost.
- New `OrderConfirmationLineDetail.tsx`: renders the sections. Edits call the existing `updateLine(index, key, value)`. Dates and units reuse `lineDateToInput`/`inputToLineDate`/`formatLineCell`.
- `OrderConfirmation.tsx`: add `selectedIndex` state, set it to 0 after fetch, reset it on "Change order", and add a radio column. `pickOperation` keeps its current form-sync behavior.
- Add a unit test for the key-fallback mapping and the blank-value handling.
