# Connect "Mass Fetch In Order Confirmation" to the Order Confirmation screen

## What you will see
- Enter a Work Order Number and click Fetch: the app calls your Mass Fetch service (POST `/dam/iw41/confirmation`, body `{"ACTION":"MASS_FETCH","ORDER":"<number>"}`).
- The order line shows the order number, description and system status (e.g. "PCNF JBFI TECO MCNF") from SAP's reply.
- The Time confirmation table shows one row per operation SAP returns: Confirmation, Operation, Sub-operation, Work center, Plant, Actual work + unit, Final/No remaining work flags, Posting date, Remaining work, Duration + unit, Work start/finish date and time, Forecast end, Reason, Confirmation text, Operation short text. Dates show as DD.MM.YYYY.
- Clicking a row fills the existing Confirmation Data boxes with that operation's values (confirmation number, work center, actual work, dates/times, etc.), as today.
- If SAP returns nothing for the order, the existing "No line items found" message shows.

## What stays the same
- Confirm (save) payload, its API, validations and messages are untouched.
- The current display API remains as a fallback when no Mass Fetch service is set up as Active.
- No other screens or API settings change.

## Technical details
- Pick the config by its body template containing `ACTION=MASS_FETCH` (fallback: active POST to `*/dam/iw41/confirmation` named "Mass Fetch..."), not by exact name; send the configured template with `ORDER` overlaid by the typed number (keep `ACTION` from the template, default `MASS_FETCH`).
- New parser in `sapOrderConfirmation.ts`: accept array or wrapped array; flatten each row = top-level fields + `CONFIRMATION_INPUT` (+ `TOTAL_CONFIRMATION_DATA` with `TOTAL_` prefix); header from first row's `HEADER_DATA`.
- Extend `orderConfirmationLines.ts` known-column order with the new SAP keys (CONFIRMATION_NUMBER, OPERATION, SUB_OPERATION, WORK_CENTER, PLANT, ACTUAL_WORK, UNIT, ..., OPERATION_SHORT_TEXT); handle YYYY-MM-DD and `0000-00-00` (shown blank).
- Row click maps new keys onto existing form keys via one alias table (e.g. CONFIRMATION_NUMBER→RUECK, WORK_CENTER→ARBPL, ACTUAL_WORK→ISMNW, WORK_START_DATE→ISDD), only for fields the form already has.
- Tests using your sample reply: config selection, request body, row flattening, header, alias mapping.
- Record the config-identification rule in project rules.

## Column labels
- Table headings and box labels use the descriptions from your field list (e.g. CONFIRMATION_NUMBER "Confirmation Number", WORK_START_TIME "Actual Work Start Time", CUMULATIVE_ACTUAL_WORK "Cumulative Actual Work Confirmed"). Any field not in the list keeps its SAP name.
