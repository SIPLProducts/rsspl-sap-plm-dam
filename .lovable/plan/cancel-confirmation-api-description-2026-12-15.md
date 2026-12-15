# Cancel Confirmation — API Description

## Requested change
Populate the existing **Description** column before **Record Type** in the **Cancel Confirmation** table using each confirmation row’s API `description` value.

## Confirmed cause
The shared FETCH_DISPLAY parser already maps each confirmation’s `description` into its line data. Cancel Confirmation renders an empty cell in that column instead of the mapped value. Operation descriptions are already rendered separately.

## Implementation
- Replace only the empty confirmation Description cell with that line’s mapped description.
- Keep missing descriptions blank; do not use operation text, Record Type descriptions or hardcoded sample text as substitutes.
- Preserve column order, operation descriptions, row grouping, checkboxes and all cancellation behavior.
- Leave Order Confirmation Display and Work Order Components unchanged.

## Technical safeguards
Reuse the existing response parser without changing API selection, requests, endpoints, CANCEL=X, CSRF handling, legacy fallback, cancellation payloads or response interpretation.

## Verification
- Extend focused response tests with distinct confirmation descriptions (`Work pending yet to confirm` and `still 9 hour work`), separate operation text and a missing description.
- Run the relevant Cancel Confirmation and FETCH_DISPLAY tests.
- Exercise a signed-in Cancel Confirmation lookup with controlled SAP replies; confirm each description appears beside its own Record Type and selection still works.
- Check desktop and narrow-screen scrolling; verify the lookup request remains unchanged. Do not perform live cancellation writes.
