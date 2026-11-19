# Save button for Order Confirmation (Mass Create)

## What you will get
- The **Confirm** button at the top of the Order Confirmation screen is replaced by a **Save** button (Confirm is removed), shown after you fetch an order.
- Save sends all fetched line items (with your edits) to SAP in one request, using your "Mass Confirmations In Order Confirmation" API (POST `/dam/iw41/confirmation?sap-client=300`, `ACTION: MASS_CREATE`).
- Success is shown only when SAP replies `STATUS: "TRUE"`; the message shows SAP's text, e.g. "Confirmation 0000136140/00000016 created successfully". Failures show SAP's message (for example "ORDER and OPERATION are mandatory").
- After a successful save the lines are re-fetched so new confirmation numbers/counters appear.
- Fetch, Cancel, the table, the Test API screen and saved API settings stay unchanged.

## Payload mapping (per table line)
```text
ACTION        = from saved template (MASS_CREATE)
ORDER         = fetched order number
CONFIRMATIONS[] = one entry per line:
  OPERATION, SUB_OPERATION, PLANT
  CONFIRMATION_INPUT: WORK_CENTER, ACTUAL_WORK, UNIT, FINAL_CONFIRMATION,
    NO_REMAINING_WORK, CLEAR_OPEN_RESERVATIONS, POSTING_DATE, ACCOUNTING_INDICATOR,
    REMAINING_WORK(_UNIT), ACTUAL_DURATION(_UNIT), WORK_START/FINISH_DATE/TIME,
    FORECAST_END_DATE/TIME, REASON, CONFIRMATION_TEXT
  CONFIRMATION_NUMBER / CONFIRMATION_COUNTER sent blank (new confirmation)
```
Values come from the edited line; keys missing on a line fall back to the saved template's first entry. Dates sent as YYYYMMDD, times HHMMSS, Yes/No as "X"/"".

## Technical details
- `src/lib/orderConfirmationMassCreate.ts`: `pickMassCreateConfig` (active POST at `*/iw41/confirmation` with `ACTION=MASS_CREATE` in body template), `buildMassCreatePayload(template, order, lines)`, `parseMassCreateResponse` (array or object; requires STATUS TRUE).
- Send through the existing untouched-body CSRF sender added for Test API (no single-line normalization).
- `OrderConfirmation.tsx`: replace the Confirm button with Save wired to the new Mass Create handler (synchronous double-submit guard); the old single-line confirm handler is no longer reachable from this screen.
- Tests: payload built from edited lines matches the supplied sample shape; STATUS FALSE/HTTP 200 without TRUE is not success.
- Record rule in project architecture notes (config identified by ACTION=MASS_CREATE, success needs STATUS=TRUE).
