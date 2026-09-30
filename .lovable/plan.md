# Update Functional Location Creation API

## Goal
Use the latest configured Functional Location POST contract exactly as supplied, while keeping the current Create Functional Location screen, F4 selectors, validation, edit flow, and all unrelated APIs unchanged.

## Confirmed current state
- The active **Create Functional Location** setting already points to `/dam/func_location/funloc?sap-client=300` with method `POST`.
- Its stored request template already contains the supplied `ACTION: "CREATE"` payload and its response preview contains `MSGTXT`, `NUMBER`, and `STATUS: "SUCCE"`.
- The current create helper reconstructs a fixed payload and omits `ACTION`, rather than preserving the complete active request template.

## Changes
1. **Preserve the configured request contract**
   - Build each create request from the active API setting’s complete body template.
   - Overlay current screen values case-insensitively onto matching configured keys.
   - Preserve `ACTION`, configured defaults, key casing, blank fields, and any future SAP fields that are not represented on the screen.
   - Do not send keys that are absent from the active configured template.

2. **Keep response handling dynamic**
   - Parse the live SAP response as an object or array of rows.
   - Determine success from the returned `STATUS`, `NUMBER`, and `MSGTXT`, including the supplied `SUCCE` / `200` format.
   - Display SAP’s returned message rather than a hardcoded success message whenever it is available.

3. **Keep API Settings synchronized**
   - Update the built-in Functional Location create sample so `ACTION` is included and the sample response matches the supplied format.
   - Continue deriving field mappings from the configured body so new SAP keys appear without being dropped.

4. **Regression and end-to-end verification**
   - Add focused tests proving `ACTION` and configured-only fields survive, screen values override their matching fields, unknown configured SAP fields remain intact, and `SUCCE` / `200` is accepted.
   - Run the relevant test suite and type checks.
   - Exercise Create Functional Location through the app using the active settings and middleware; verify the outgoing POST URL/body and that the returned SAP message is shown. If the private SAP network is unreachable from the preview environment, verify the complete browser-to-middleware request and response flow with interception and clearly report that network limitation.

## Scope protection
No visual changes, no changes to Functional Location Change/Display, no changes to F4 data sources, middleware behavior, or any other SAP API.
