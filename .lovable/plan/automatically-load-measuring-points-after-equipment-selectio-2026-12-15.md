# Automatically load Measuring Points after Equipment selection

## Confirmed cause
The Initial screen's Equipment picker currently calls `changeEquipment`, which updates Equipment and clears stale point data but does not call the Equipment-to-Measuring-Points API. That API is currently called only after opening Measuring Point F4 and clicking its Continue button.

## Changes
1. Make selecting Equipment from the Initial screen's F4 immediately call the existing Equipment-to-Measuring-Points lookup using the selected value—not a previous state value. No additional Measuring Point search or Continue click will be required to fetch the list.
2. Automatically display the returned measuring points using the existing results table: Measurement position (`PSORT`), Description (`PTTXT`), Category (`MPTYP`), and Measuring Point (`POINT`). Let the user choose a point rather than silently choosing among multiple results.
3. When a point is selected, fill Measuring point, clear its validation error, and call the existing point-detail lookup to populate Equipment description, position, and the existing document details.
4. Keep manual Equipment entry: fetch when entry is committed by leaving the field or pressing Enter, not on every keystroke. Blank Equipment must not trigger a lookup.
5. Preserve Measuring Point F4 for manual search, restrictions, and retry. Reuse the automatically fetched results where applicable to avoid duplicate calls when opening the same list.
6. Show loading, empty-result, and error feedback; permit retry. Changing Equipment clears the previous point and results, and late responses must not overwrite a newer Equipment selection or reopen a dismissed list.

## Preserve existing behavior
- Reuse the configured GET lookup and its `point.equnr` request body, with identifier strings and leading zeros retained.
- Keep existing SAP configuration selection, response mappings, environment isolation, proxy transport, and CSRF handling unchanged.
- Do not add Equipment to Save requests or change readings, dates, times, Read by, required-point validation, or Save result handling.
- Limit changes to the Initial screen and shared Measuring Point dialog integration; do not modify the shared Equipment picker behavior for other screens.

## Technical approach
Separate Equipment editing from committed selection. Add a screen-scoped guarded lookup flow and allow the existing Measuring Point dialog to display its results immediately after Equipment selection. Keep list loading separate from selected-point detail loading to avoid feedback loops when point details update Equipment.

## Verification
- Assert that F4 Equipment selection immediately makes one lookup with the selected Equipment, without opening Measuring Point F4 or pressing Continue.
- Test manual commit, blank entry, two Equipments with different lists, duplicate-trigger prevention, late responses, dismissed lists, empty replies, errors, and retry.
- Verify point selection triggers the correct detail request and displays its returned values.
- Run focused Measuring Document tests and a signed-in desktop/mobile browser flow through selection, point details, Continue, and a controlled Save; inspect unchanged lookup and Save bodies without making a live SAP write.
- Check preview diagnostics and clearly report any live SAP verification limitation.