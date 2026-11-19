# Remove the "Confirmation Data" section from Order Confirmation

## What changes
- The "Confirmation Data" box (Plant, Work Center, Personnel Number, Posting Date, Actual/Remaining Work, reasons, the three confirmation checkboxes, actual start/finish dates and times, Confirmation Text) is no longer shown on the Order Confirmation screen.
- Everything else stays as is: Work Order fetch, Order section, Time confirmation table, Additional fields, Confirm/Cancel buttons.

## Technical details
- In `src/pages/OrderConfirmation.tsx`, delete only the JSX block rendering `sectionHead('Confirmation Data')` and its groups (confirmation, indicators, dates, text).
- Form state, Mass Fetch mapping, row selection filling values, and the Confirm payload are untouched, so values fetched from SAP still go out with Confirm exactly as before (hidden fields keep their values).
