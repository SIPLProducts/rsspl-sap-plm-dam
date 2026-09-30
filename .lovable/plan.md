# Integrate Functional Location POST FETCH and Equipment Display

## Goal
Use the configured Functional Location `POST` API with `ACTION: "FETCH"` to load a selected Functional Location and display its live master data plus SAP-style Equipment table, without changing unrelated APIs or behavior.

## Confirmed current state
- The existing list screen calls the configured Functional Location `GET` API and currently places all nested Equipment sections after the complete location list.
- The new API uses the same configured endpoint with `POST` and a request containing `ACTION`, `TPLNR`, and `TPLKZ`.
- The supplied response is a single Functional Location object containing the Create payload fields; its `EQUIPMENT` value is empty for the supplied location.
- The user selected the **POST FETCH response** as the only source for the Equipment table. Therefore, the app will not substitute rows from the existing GET response when FETCH returns no equipment.

## Changes
1. **Add a configuration-driven FETCH call**
   - Resolve the active Functional Location POST setting through the existing global SAP system and middleware configuration.
   - Build the request from the configured payload template, overriding only `ACTION` with `FETCH` and supplying the selected live `TPLNR` and `TPLKZ` values case-insensitively.
   - Preserve configured URL, credentials, headers, field casing, and any configured fields; do not hardcode host details or SAP records.

2. **Load selected Functional Location details from FETCH**
   - When a location is opened, call POST FETCH and hydrate the existing Functional Location screen from its response.
   - Display all fields defined by the active Create API payload, in configured order, using matching live FETCH response values.
   - Remove response-only fields not present in the Create payload and never fill cells with sample data.

3. **Render the SAP-style Equipment table from FETCH only**
   - Normalize Equipment data when the FETCH response returns it as a nested array or supported response collection.
   - Place the Equipment table directly with the selected Functional Location details.
   - Derive all returned Equipment columns dynamically, with SAP-style labels and ordering for recognized fields such as Pos., Equipment, Sb-Eq, Description, EqmtType, Mfr, and Model; append additional returned keys automatically.
   - Render subordinate-equipment values as checkbox states and preserve compact alignment, borders, and horizontal scrolling from the SAP reference.
   - If FETCH returns an empty Equipment value, show the Equipment section with an explicit no-equipment result rather than inventing rows or falling back to GET data.

4. **Preserve the existing list and flows**
   - Keep the current GET list, filters, charts, refresh, Create/Change actions, navigation, F4 selectors, and other APIs unchanged.
   - Remove the detached Equipment blocks from the bottom of the list so equipment is shown only in the selected location’s FETCH-driven view.

5. **Verification**
   - Add tests for the exact `ACTION: FETCH`, `TPLNR`, and `TPLKZ` request overlay; flat and nested response handling; Create-field filtering; dynamic Equipment columns; and empty-equipment behavior.
   - Verify the list-to-location flow at desktop and mobile widths, including POST URL/body, live field values, SAP-style Equipment layout, empty results, navigation, and unchanged list behavior.
   - Run the relevant tests and confirm the preview remains healthy.

## Scope protection
No middleware, backend, endpoint, API Settings, Create/Change payload, F4 selector, or unrelated screen changes. No hardcoded Functional Location or Equipment values.
