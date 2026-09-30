# Integrate Functional Location POST FETCH on Enter

## Goal
On the existing Functional Location form, use the configured `POST` API with `ACTION: "FETCH"` when the user enters the required lookup values and presses Enter, then populate the same screen with the live response and its SAP-style Equipment table.

## Confirmed current state
- The existing form already provides Functional Location Label (`TPLNR`) and Structure Indicator (`TPLKZ`) controls.
- The new API uses the configured Functional Location endpoint with `POST` and requires `ACTION`, `TPLNR`, and `TPLKZ`.
- The supplied response is a single Functional Location object containing the Create payload fields; its `EQUIPMENT` value is empty for that example.
- The user selected the **POST FETCH response** as the only source for Equipment rows.

## Changes
1. **Trigger FETCH from the existing form**
   - Listen for Enter on the Functional Location Label field without changing the form layout.
   - When both `TPLNR` and `TPLKZ` are available, call the API using current field values; if either required value is missing, retain the screen and show the existing validation style instead of sending an incomplete request.
   - Prevent the Enter key from accidentally invoking Create or Change Save.

2. **Build the configured FETCH request**
   - Resolve the active Functional Location POST setting through the existing global SAP system and middleware configuration.
   - Start from its configured request template and overlay `ACTION: "FETCH"`, the entered `TPLNR`, and selected `TPLKZ` case-insensitively.
   - Preserve configured URL, credentials, headers, field casing, and configured fields; do not hardcode host details or SAP records.

3. **Populate the existing screen dynamically**
   - Normalize the returned object or supported response wrapper and fill the current Functional Location controls from the live response.
   - Display all fields represented by the active Create API payload and remove response-only fields not included in that configured payload.
   - Preserve existing field behavior, selectors, validation, Save/Cancel actions, Create/Change flows, and navigation.

4. **Render Equipment from POST FETCH only**
   - Add the SAP-style Equipment section to this same form and populate it only from Equipment data returned by POST FETCH.
   - Derive returned Equipment columns and cell values dynamically. Apply SAP labels/order for recognized keys such as Pos., Equipment, Sb-Eq, Description, EqmtType, Mfr, and Model, then append additional returned keys automatically.
   - Render subordinate-equipment values as checkbox states and preserve compact alignment, borders, and horizontal scrolling from the reference.
   - If FETCH returns an empty `EQUIPMENT` value, keep the Equipment section visible with a clear empty result; do not invent rows or fall back to the existing GET list.

5. **Keep the list behavior stable**
   - Leave the current GET list, filters, charts, refresh, links, and all unrelated APIs unchanged.
   - Remove the detached Equipment blocks from the bottom of the list because Equipment will be shown with the selected FETCH result on the existing form.

6. **Verification**
   - Add tests for the exact FETCH overlay, Enter behavior, required-value validation, flat and wrapped responses, Create-field filtering, dynamic Equipment columns, and empty-equipment handling.
   - Verify the form flow at desktop and mobile widths: enter `TPLNR`, select `TPLKZ`, press Enter, confirm the POST URL/body, live field population, Equipment display, Save protection, and unchanged list navigation.
   - Run the relevant tests and confirm the preview remains healthy.

## Scope protection
No middleware, backend, endpoint, API Settings, Create/Change payload, F4 selector, or unrelated screen changes. No hardcoded Functional Location or Equipment values.
