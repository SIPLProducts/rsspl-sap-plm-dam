# Restore API Descriptions in Both Confirmation Screens

## Scope
Ensure **Order Confirmation Display** and **Cancel Confirmation** show each confirmation’s returned `description` in the existing **Description** column before **Record Type**. Use the screenshots and previously supplied replies; no further upload is required.

## Confirmed findings
- Both screens currently render the mapped confirmation description.
- The shared FETCH_DISPLAY parser reads `description` from confirmation rows.
- Display chooses APIs from its browser cache; Cancel refreshes the saved configurations before choosing.
- The earlier uploaded Cancel reply has nine confirmation rows with blank descriptions. The new Postman screenshot shows populated descriptions, so these are not equivalent response examples.

The current live failure’s cause remains unconfirmed. Another cell-only change is not sufficient evidence of a fix.

## Work
1. **Trace both lookups.** Check the active configuration and the actual response received for the same order in each screen. Compare returned description values with the parsed rows and visible cells. Establish whether the difference is connection/cache selection, response structure, or mapping.
2. **Correct only the demonstrated mismatch.** If stale selection is reproduced, make Display refresh configurations using the existing bounded settings read, retaining cache fallback. If the supplied response is misread, correct the shared response-only extraction for the verified structure and reuse it in both screens. Preserve all other field mappings.
3. **Keep descriptions record-specific.** Use each confirmation’s own `description`; never substitute operation text, Record Type Description, sample values or another confirmation’s text. Missing SAP descriptions remain blank.
4. **Report any remaining live limitation honestly.** If live SAP cannot be reached, validate both screens with the available response structures and identify the unverified live boundary. Do not claim a fabricated mapping change resolves blank SAP data.

## Technical safeguards
Keep existing endpoints, methods, API selection criteria, environment isolation, request envelopes, CSRF handling and legacy Mass Fetch fallback. Display retains blank CANCEL; Cancel retains CANCEL=X. Do not change cancellation writes, retry writes, alter saved API configurations, or modify Work Order Components.

## Verification
- Test distinct descriptions, missing descriptions, separate operation text, key casing and supported response structure without changing unrelated values.
- Where configuration refresh changes, test stale-cache selection and read failure fallback.
- Run focused Display, Cancel, FETCH_DISPLAY and cancellation regression tests.
- Exercise both signed-in Order lookup flows and verify descriptions through the actual table cells, not just parser output. Check Display selection/Actual Data and Cancel selection, without performing live cancellation.
- Verify desktop/mobile scrolling, unchanged request bodies and clean preview diagnostics.
