# Functional Location Display API Update

## Goal
Update the existing Functional Location display integration to consume the configured live GET API at `/dam/func_location/funloc?sap-client=300` and display the supplied nested response dynamically, while preserving the current screen and all unrelated behavior.

## Current state confirmed
- The active **Display Functional Locations** setting already uses the requested GET endpoint and contains the supplied response shape.
- The screen already loads through the shared SAP configuration and middleware rather than a hardcoded URL.
- The current response parser expects an array. The supplied response is one object containing `FUNCTIONAL_LOCATION` plus a sibling `EQUIPMENT` array, so it currently produces no display row and does not retain the equipment data.

## Changes
1. **Support the supplied live response shape**
   - Accept a single top-level response object as well as the existing array and OData response shapes.
   - Normalize `FUNCTIONAL_LOCATION` for the existing search, filters, charts, link navigation, and edit flow.

2. **Display every returned field dynamically**
   - Preserve all Functional Location fields in their SAP response order.
   - Flatten sibling nested objects and arrays into collision-safe field paths, such as equipment item fields, so every live response value can appear in the existing table.
   - Derive columns from the actual live response; future SAP fields will appear automatically without hardcoded field lists.
   - Keep configured display labels where mappings exist and use readable generated labels for newly returned fields.

3. **Preserve existing behavior**
   - Keep the current page layout, filters, charts, refresh action, create action, Functional Location link, loading state, and errors unchanged.
   - Do not change Create/Change Functional Location APIs, F4 APIs, middleware behavior, or any other module.

4. **Regression coverage and verification**
   - Add tests using the exact supplied nested object shape, including both Equipment records, blank values, numeric zero, and dynamic field ordering.
   - Retain coverage for the previously supported array and OData response shapes.
   - Verify the Functional Location screen end-to-end with the active setting: the GET is sent through the configured middleware, one Functional Location row is shown, all nested response values are available in dynamic columns, and existing navigation/filter behavior still works.

## Technical note
No endpoint, credentials, or response values will be embedded in the display logic. Runtime URL and authentication continue to come from the active SAP System, API, and Middleware settings.
