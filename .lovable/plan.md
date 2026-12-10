# Display Order Confirmation: "Actual Data" view (UI only)

## What changes for the user
On Order Confirmation > Display, after searching an order:
- Clicking a confirmation row (e.g. 135629 / 1) highlights it as selected.
- A new **Actual Data** button above the table becomes active once a row is selected.
- Clicking it opens the "Display PM Order Confirmation: Actual Data" view, laid out like the SAP screenshot, with a Back button to return to the overview.

## Layout (read-only, SAP style)
- Header: Order + description, Oper./Act. + description, System Status.
- **Confirmation Data** panel: Confirmation / counter + record type (I40); Work Center + Plant + text; Personnel no.; Wage type; Actual Work + unit; Activity Type; Posting Date; Final Confirmation, No Remaining Work, Clear Open Reservations ticks; Acct Indicator; Remaining Work + unit; Work Start / Work Finish (date + time); Actual Duration + unit; Forecast End (date + time); Reason; Confirmation text; Long Text Exists tick.
- **Total Confirmation Data** panel: Cumulative Actual Work, Act. Duration, Forecast Work, Planned Duration (each with unit), Actual Start / Actual End (date + time).

## Data for now
Fields the selected row already has (order, operation, confirmation/counter, work center, posting date, actual work, unit, activity type, final tick, record type) are filled from it; all other fields show blank placeholders, ready for the API you'll integrate later. No new SAP request is made.

## Unchanged
Order search, overview table, Cancel Confirmation screen and all SAP requests.

## Technical
- New `src/components/order-confirmation/ActualDataView.tsx` (disabled inputs in a two-column grid, semantic tokens).
- `OrderConfirmationDisplay.tsx`: `selectedLine` state, row click selection, toolbar button, view toggle.
