# Inspection Lot-only entry on Usage Decision Change

## Requested change
Replace the top **Plant**, **From Date**, and **To Date** filter fields with a single **Inspection Lot** input on Usage Decision Change only. Keep the existing Get Details button and compact, aligned entry row.

The screenshot identifies the top filters, so the read-only Plant value inside Usage Decision Details and the table's Plant column remain unchanged.

## Loading behavior
- Enter an Inspection Lot and click Get Details to load that lot directly.
- Use the existing `fetchUsageDisplayDetail` and `fetchUsageDecisionDetail` reads, both with the unchanged `{ DETAIL: { INSPLOT: enteredLot } }` payload.
- Do not call the Plant-required LIST search from this screen or send invented Plant/date values. The existing shared LIST helper and its Plant validation remain untouched for other screens.
- Preserve the inspection-lot table, its columns, Filter Order, and View action. Populate it only from the matching SAP detail reply for the entered lot, with no fabricated status or missing values.
- Require a nonblank Inspection Lot before loading. Keep the entered identifier unchanged apart from trimming; do not add an unrequested length restriction or number conversion.
- Changing the input clears the loaded lot, UD Code draft, errors and expanded results. Show loading, no-data and SAP errors without leaving an old lot available for submission.
- Keep the SAP environment and lot-identity checks and late-response protection. Block input changes and duplicate requests while a write is in progress.

## Preserve existing behavior
- Only UD Code remains editable in Usage Decision Details, using the existing live SAP code choices.
- Completion Date remains read-only from the saved SAP value; all other detail fields remain read-only.
- Keep Result Recording View and Split read-only and on demand.
- Keep UD Submit and its existing SAVE-then-SUBMIT sequence, payload keys, saved-date handling, validations and SAP response messages unchanged.
- Leave Create, Display, Results Recording, sidebar order, routes, permissions, SAP settings, shared transports and backend unchanged.

## Technical changes
- Modify only the new Change page and its focused tests, plus the work tracker.
- Replace Plant/date request state with a URL-backed Inspection Lot entry and a submitted request containing the lot, active SAP environment and refresh identifier.
- Retain separately keyed queries for the submitted lot's details and characteristics. Derive the table's single loaded record from SAP-returned details, not from input alone.
- Remove only unused Plant/date controls and LIST imports from the Change page; do not modify their shared implementations.
- No migration, API configuration change, edge-function change, live SAP write or QAS deployment.

## Verification
- Update Change-screen tests for Inspection Lot-only entry, no LIST request, exact unchanged DETAIL bodies, blank-lot blocking, mismatched/no-data replies, input-change reset and late replies.
- Retain tests for editable UD Code, read-only saved date, Result Recording View/Split, and exact SAVE then SUBMIT payloads with failure stopping SUBMIT.
- Run existing Calibration Create/Display/write/sidebar tests as regressions.
- Check the running screen with mocked SAP replies on desktop and phone: entry layout, Get Details, loaded table/View, code edit, read-only date and unchanged submit requests.
- Confirm compilation is clean and save the change without deploying it to QAS.
