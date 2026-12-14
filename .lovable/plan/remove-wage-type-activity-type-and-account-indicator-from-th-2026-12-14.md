# Remove Wage Type, Activity Type and Account Indicator from the Actual Data screen

## What changes

On the **Display PM Order Confirmation: Actual Data** screen (opened by selecting a
confirmation record and clicking **Actual Data**), three field rows are removed:

- Wage type
- Activity Type
- Acct Indicator

Every other row stays exactly as it is: Confirmation, Work Center, Personnel no.,
Actual Work, Posting Date, the three tick boxes, Remaining Work, Actual Duration,
Work Start, Work Finish, Forecast End, Reason, Confirm. text, and the whole
**Total Confirmation Data** panel.

## What is deliberately untouched

- The SAP request and response handling for Actual Data
  (`FETCH_CONFIRMATION_DETAIL` call, its parser, and the values it reads) — the
  screen simply stops displaying those three boxes.
- The shared IW41 slot definitions used by the Enter-confirmation popup, so that
  popup keeps its current layout.
- Save / submit payloads, field mappings, Record Type descriptions, and every
  other Order Confirmation screen.

## Technical details

- Single file edit: `src/components/order-confirmation/ActualDataView.tsx` —
  delete the three `<Row label="Wage type">`, `<Row label="Activity Type">` and
  `<Row label="Acct Indicator">` lines from the **Confirmation Data** grid.
- No changes to `src/lib/orderConfirmationDetailLayout.ts`,
  `src/lib/sapOrderConfirmation.ts`, or `src/pages/OrderConfirmationDisplay.tsx`.
- The `activityType` / `accountingIndicator` values remain on the parsed detail
  object and in the line records; they are just no longer rendered.

## Verification

- Build/typecheck clean.
- Playwright run on `/order-confirmation/display` with a stubbed SAP reply:
  select a confirmation, open Actual Data, and confirm the three labels are gone,
  the remaining labels are still present, and the screen still loads SAP data with
  no page errors.
