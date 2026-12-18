# Order Confirmation Time Pickers

## Scope
Add easy time selection beside Work Start, Work Finish, and Forecast End in the editable Order Confirmation Actual Data dialog shown in the screenshot. Keep manual entry available and preserve existing API keys and functionality.

## Changes
1. Add a clock button that opens hour, minute, and second selections, with a Done button and keyboard-accessible controls.
2. Bind each picker to the same selected operation row and existing time key used by its current input:
   - Work Start: `WORK_START_TIME` or existing `ISDZ` alias.
   - Work Finish: `WORK_FINISH_TIME` or existing `IEDZ` alias.
   - Forecast End: `FORECAST_END_TIME` when supplied by the existing dialog configuration.
3. Use the same control for the corresponding editable time columns already present in the Time confirmation table, so table and dialog edits remain synchronized. Do not add hidden columns or new request keys.
4. Keep seconds, blank values, and existing returned values intact. Opening or closing a picker must not change a value. In particular, preserve the screenshot's `24:00:00` unchanged unless the user selects a replacement; do not silently convert it to midnight or introduce a new validation restriction.
5. Preserve compact versus colon-separated time representation where needed for the current path. Continue using the existing Save builders and their time conversion without changing them.

## Unchanged
- Dates and their controls, other field sizes, row selection, operation navigation, Save, and SAP response/error handling.
- Existing API configurations, payload mappings, aliases, response parsing, and database structures.
- Read-only Display and Cancel Actual Data screens and their permissions.
- Other modules' shared time controls.

## Technical details
The editable dialog currently renders companion times as plain inputs in `OrderConfirmationActualDataDialog.tsx`. The line table also renders these time values as plain inputs in `OrderConfirmation.tsx`. Add an Order Confirmation-scoped time control using the existing popover primitives, keeping its popup interactive inside the dialog. Update only these editable rendering paths and add a small format adapter if needed.

The existing MASS_CREATE builder converts colon-separated times to compact SAP time strings. Preserve that builder and the legacy Save contract. Do not add forecast fields where the existing configuration does not supply them.

## Verification
- Add focused tests for selection of all three times, seconds, blanks, compact/colon formats, and preserving `24:00:00` without an edit.
- Verify exact existing request keys and selected operation values through the current MASS_CREATE and legacy builders; ensure other rows are unchanged.
- Run relevant Order Confirmation tests and check the latest build result.
- Check the running app on desktop and mobile with controlled SAP responses: loaded times, popup selection inside the dialog, manual entry, table/dialog synchronization, switching selected operations, and one unchanged simulated Save.

## Deployment
Do not publish or deploy to QAS or Production as part of this change.