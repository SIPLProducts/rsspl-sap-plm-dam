# Initial Measuring Document: Equipment-based Measuring Point F4

## Confirmed current behavior
- The Initial screen already uses the shared Measuring Point F4 dialog and passes its selected Equipment into the search.
- The existing lookup sends Equipment as `point.equnr` and maps SAP `PSORT`, `PTTXT`, `MPTYP`, and `POINT` into the results table shown in your screenshots.
- Selecting a result already fills Measuring point and requests its details. The exact remaining runtime issue has not yet been reproduced.

## Implementation
1. Verify the complete Initial-screen flow: select or type Equipment → open Measuring Point F4 → confirm the Equipment restriction → Continue → select a returned measuring point.
2. Reuse the existing dialog and equipment-to-points lookup rather than introducing another API or separate search implementation. Correct any demonstrated Initial-screen wiring issue so every search uses the current selected Equipment, including after Equipment changes and reopening the dialog.
3. Populate the results dynamically from SAP, retaining Measurement position, Description of measuring point, Cat, and MeasPoint. Selecting a row must fill the Initial screen's Measuring point, clear its required-field error, and load the existing point details.
4. Keep loading, empty-result, error, Back, Cancel, and retry behavior. Prevent responses from an earlier search or a closed dialog from replacing current results.

## Safeguards
- Preserve the existing restriction-and-Continue workflow shown in your screenshots; do not automatically choose a measuring point.
- Keep manual point entry and the existing required-point validation. Equipment remains optional for manual point entry and required for the equipment-based search.
- Do not add Equipment to the Create Measurement Document Save payload or change readings, date/time, Read by, or success handling.
- Preserve existing API configuration selection, request templates, response mappings, SAP environment isolation, proxy transport, and CSRF behavior.
- Limit changes to the Initial screen and its shared F4 interaction where verification demonstrates they are needed.

## Technical details
- Reuse `MeasuringPointF4Dialog`, `fetchMeasuringEquipmentPoints`, and `fetchMeasuringPoint`.
- Keep the equipment lookup body in its configured `point` wrapper and retain leading zeros in Equipment and point identifiers.
- Extend the existing measuring-document equipment and lookup tests rather than creating a parallel implementation.

## Verification
- Test Equipment A and Equipment B returning different point lists, typed and F4-selected Equipment, dialog reopen, row selection, blank Equipment, empty replies, request errors, and late replies.
- Run the focused existing Measuring Document tests.
- Check the full Initial-screen flow in the browser on desktop and mobile, including the returned point value and subsequent Continue.
- Inspect the outgoing lookup body and a controlled Save request to confirm unchanged SAP contracts; do not perform a live SAP write for verification.
- Clearly distinguish controlled browser checks from any live SAP behavior that cannot be verified.