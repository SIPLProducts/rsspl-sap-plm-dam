# Work Order: make Basic Start/Finish Date reliably default to today

## Root cause
1. The Create screen fills its boxes twice: once when it opens, and again a moment later when the saved Create Work Order setup finishes loading. The earlier fix only covered the first fill, so the second one wiped the dates back to blank.
2. Your screenshot is from the live site (rsspldam.siplproducts.com), which hasn't been republished since that fix, so it couldn't show up there yet anyway.

## Fix
- Apply the "blank → today" default in both fills, so whichever fill runs last still shows today's date.
- Dates you've already typed, and dates from Convert to Work Order, still win.
- Change and Display are untouched, so they still show the dates from SAP.

## Preventing it from coming back
- Add a test confirming the setup reload keeps today's date.
- Open Create Work Order in the browser, wait for the setup to load, and check that both boxes show today's date.

## Technical details
- `src/pages/CreateWorkOrder.tsx` line ~388: wrap `applyWorkOrderPrefill(...)` with `withDefaultWorkOrderDates(...)`, the same as the initial state. Touched-field restore still runs after it, so user edits are kept.
- Republish afterwards so the live domain gets the fix.
