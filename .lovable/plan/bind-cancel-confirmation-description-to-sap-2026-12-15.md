# Bind Cancel Confirmation Description to SAP

## Requested result
Populate the **Description** column on **Cancel PM Order Confirmation: Operation Overview** from each corresponding API row’s `description` value, as highlighted in the screenshots. Do not hardcode description text or change other mappings or functionality.

## Confirmed findings
- The highlighted response key is `description`, separate from `operationDescription` and record-type descriptions.
- The current `buildFetchDisplayOverview` already reads confirmation-row `description`, and the Cancel Confirmation table renders it. Existing tests check distinct descriptions and blank values.
- An older uploaded response for order `210000000341` contains blank confirmation-row descriptions, matching the blank cells in the third screenshot; it contains nonblank descriptions on operation rows. This does not establish what the latest live response contains.
- The cause of the reported mismatch is therefore not yet confirmed; a missing binding cannot be assumed.

## Implementation
1. Verify the current Cancel Confirmation flow from the selected Cancel Display API response through the displayed table. Check the matching operation and confirmation/counter identities to establish whether text is lost in presentation or absent from the returned row.
2. Correct only a demonstrated Description binding issue. Use each row’s own `description` value; preserve operation grouping, existing aliases for other fields, record-type text, and confirmation identities. Do not substitute order text, operation text, API Settings sample responses, or another row’s description when a confirmation description is blank.
3. If the current binding already works, retain it and add targeted regression coverage instead of changing working SAP mappings. If a live response is unavailable, report that limitation without claiming a live fix.

## Technical boundaries
- Keep the existing `FETCH_DISPLAY` request, `CANCEL=X`, configuration selection, proxy/CSRF transport, cancellation requests, refresh behavior, and Mass Fetch fallback unchanged.
- Restrict any correction to response presentation in `orderConfirmationDisplay.ts` and/or `OrderConfirmationCancel.tsx`; do not edit API Settings or write builders.
- Because Display shares the response parser, verify its existing behavior remains unchanged.

## Verification
- Test several confirmations with different `description` values, including multiple counters under one operation.
- Test that blank/missing descriptions remain blank and do not inherit operation or record-type text; distinguish `description` from `operationDescription` when both are returned.
- Run the related Display and Cancel Confirmation tests.
- Check the actual Cancel Confirmation screen with controlled responses: load an order, verify descriptions on their matching rows, then load a different order and verify the descriptions update. Confirm Description loading triggers no cancellation write.
- Review the table at desktop and narrow widths, check preview diagnostics, and perform no live SAP cancellation.