# Actual Data Display: connect the FETCH_CONFIRMATION_DETAIL API

## What the user will see
- On Order Confirmation > Display, picking a confirmation row and pressing **Actual Data** now loads that confirmation's details from SAP. While it loads, a short "Loading" note shows, and if SAP sends a message instead of data, that message appears.
- The Actual Data screen fills in from SAP's reply:
  - **Header:** Order, Order Description, Operation, Operation Short Text, System Status.
  - **Confirmation:** Confirmation Number / Counter, Cancellation Counter, Work Center, Plant, Actual Work + Unit, Final Confirmation, No Remaining Work, Clear Open Reservations ticks, Posting Date, Accounting Indicator, Remaining Work + Unit, Actual Duration + Unit, Work Start / Finish date and time, Forecast End date and time, Reason, Confirmation Text.
  - **Total confirmation data:** Cumulative Actual Work + Unit, Actual Duration + Unit, Forecast Work + Unit, Planned Duration + Unit, Actual Start / End date and time.
- Dates show as DD.MM.YYYY (both `2026-11-26` and `20261126` styles), times as HH:MM:SS; zero dates like `0000-00-00` stay blank.
- Until SAP answers (or if it fails), the boxes keep the values from the selected row, as today.

## Cancel flag
- From the Display screen the request sends `cancel: ""`.
- `cancel: "X"` is sent only when the screen is opened for cancellation (reserved for the Cancel Confirmation screen; nothing there changes now).

## Not changed
- The Display search (FETCH_DISPLAY), Cancel Confirmation, Mass Fetch/Create/Cancel and all other SAP requests and mappings stay as they are.

## Technical details
- `src/lib/sapOrderConfirmation.ts`: `findConfirmationDetailConfig()` = active PUT on `*/dam/iw41/confirmation` whose body template has action `FETCH_CONFIRMATION_DETAIL` (case-insensitive key), fallback name matching "actual data". Excluded from the FETCH_DISPLAY / cancel-display pickers.
- `buildConfirmationDetailPayload(cfg, {order, operation, counter, cancel})`: keeps template key casing (lowercase as supplied), sends `{action, order, operation (4-digit), counter, cancel}`; `fetchConfirmationDetail()` sends via the existing proxy sender with CSRF like other PUTs.
- `parseConfirmationDetail(reply)`: reads `operationDetails[]` (matching operation), maps `headerData`, `confirmationInput`, `totalConfirmationData`; returns SAP `MESSAGE/MSGTXT` when no details.
- `ActualDataView.tsx`: fetch on open with a stale-response guard, render the mapped values read-only, fall back to row values.
- Test `src/test/orderConfirmationDetail.test.ts`: payload shape (cancel "" from Display), parsing of the supplied sample (136301 / 1, 3750EL, 26.11.2026 14:53:52, ticks X), zero date blank.
- One rule line in `src/lib/AGENTS.md` for how the API is identified.
