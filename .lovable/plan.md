# Automatically Load Display Work Centers

## Scope
- Remove only the Work Center, Plant, and blue Search controls shown at the top of the reference screen.
- Keep the existing local table search, Plant/Category/Control Key filters, summary cards, charts, Create action, expandable capacity details, and Edit navigation unchanged.

## Implementation
- Load Display Work Center records automatically when the Work Centres screen opens, matching the Functional Locations display behavior.
- Call the configured Display Work Center GET API without a request body or client-side ARBPL/WERKS restriction so every returned record is shown.
- Keep the existing loading and error states, and add a header Refresh SAP action plus retry behavior consistent with Functional Locations.
- Continue building top-level and nested capacity columns from the actual SAP response. Use API Settings field descriptions for known fields and readable fallback labels for any new fields, without dropping empty strings or numeric zero values.
- Preserve the shared fetch function used by Edit Work Center so selecting a record still loads only the chosen Work Center details without changing Create or Change APIs.

## Verification
- Add focused coverage for automatic unfiltered display fetching while retaining filtered lookup behavior for Edit Work Center.
- Verify in the running preview that records load without user input, all dynamic columns and capacity details render, local filters/charts still work, and Work Center/Edit navigation remains functional.
