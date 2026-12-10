# Connect "Display Order Confirmation" (FETCH_DISPLAY) to the Display screen

The screen shown in the screenshot (Order Confirmation > Display, "Display PM Order Confirmation: Confirmation Overview") will read from the new SAP API you saved in API Settings, and show every field it returns.

## What changes for the user
- Typing an order and pressing Search calls the new API: PUT `/dam/iw41/confirmation` with
  `{"ACTION":"FETCH_DISPLAY","ORDER":"<typed order>","CANCEL":""}`.
- The order description ("Maintenance Test123") appears next to the order box.
- The table is filled from the reply's `confirmations` list:
  - Operation rows (with an operation number) show Op., SubO, Ty., Spl, Description, Execution Start/End, Forecast work, Work, Earliest/Latest start, Earliest/Latest end.
  - Confirmation rows under each operation show Conf. (confirmationNo / counter), F (final), C (reversed), cancellation counter, Pstg Dt., Work Ctr, Act. Work, Un., ATy., Ty. (recordType, e.g. I40), forecast work and work.
  - Dates shown as DD-MM-YYYY; "0000-00-00" and zero values show blank.
- "No confirmations found" message when the reply has no usable rows; SAP's own message is shown if it returns one.
- If the new API is not set up or inactive, the screen keeps using the current Mass Fetch API exactly as today.

## Not changed
- Mass Fetch, Mass Create, Mass Cancel, Cancel Confirmation screen, Order Confirmation create screen, Work Order Create/Change/Display, and all other API settings and payloads.

## Technical details
- `src/lib/sapOrderConfirmation.ts`: add `pickFetchDisplayConfig` (active PUT on */dam/iw41/confirmation whose template ACTION=FETCH_DISPLAY; fallback name "Display Order Confirmation") and `callOrderConfirmationFetchDisplay` (template overlaid with ORDER, CANCEL kept as configured, sent as PUT with existing CSRF behavior). Exclude FETCH_DISPLAY from `pickMassFetchConfig`'s `FETCH` fallback.
- `src/lib/orderConfirmationDisplay.ts`: add `buildFetchDisplayOverview(body)` reading camelCase keys (case/underscore-insensitive, so ORDER_DESCRIPTION etc. also work), grouping confirmation rows under the preceding operation row; add `reversed` and `cancellationCounter`, `activityType` to line data.
- `src/pages/OrderConfirmationDisplay.tsx`: prefer the FETCH_DISPLAY config, fall back to Mass Fetch; render the extra fields in the existing columns.
- Tests in `src/test/` using the supplied response sample: grouping, header text, date/zero blanking, payload shape.
- Record the identification rule in `src/lib/AGENTS.md`.
