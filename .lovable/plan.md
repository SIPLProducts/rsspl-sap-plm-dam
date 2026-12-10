# Order Confirmation Display — one combined table

Remove the Confirmations / Dates buttons and show everything in a single table that scrolls sideways, like SAP's overview (the Dates columns continue to the right of the Confirmations columns).

## Columns, left to right
Op., SubO, Ty., Spl, Conf., F, C, Pstg Dt., Work Ctr, Act. Work, Un., ATy., Description, Ty., Execution Start, Execution End D, Forecast work, Work, Earl.start date, Latest start, EarliestEndDate, Lat.finish date

- **Operation row:** operation number, description and all dates and work values, in green.
- **Confirmation lines:** number, F/C ticks, posting date, work centre, actual work, unit, type, and Forecast work / Work when SAP sends them.
- Op. column and the header stay frozen while scrolling; Order row and panel title unchanged.

## Technical details
- Only `src/pages/OrderConfirmationDisplay.tsx`: drop the `view` state and toggle, render one merged column list. No change to the lookup, reply reading or tests.
