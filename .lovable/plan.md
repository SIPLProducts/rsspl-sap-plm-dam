# Update Display Functional Location API

Replace only the Display Functional Locations contract with the supplied GET endpoint and 27-field SAP response, while preserving the existing screen layout, filters, charts, create/change flows, navigation, and unrelated APIs.

## Verified current state

- The saved `Display Functional Locations` entry is active, uses GET, and already has `/dam/func_location/funloc?sap-client=300`; it inherits the active DEV system at `http://10.150.1.21:8103` with SAP client `300`.
- The saved display entry currently has no field mappings or response preview.
- The Functional Locations screen already loads this API through the middleware, shows loading/error/retry/empty states, and uses the returned rows for its filters, counts, charts, table, and edit navigation.
- The current response normalizer recognizes the core SAP keys, but it does not retain the complete 27-field response. It also maps `SWERK` and `IWERK` to the opposite form roles used by the existing Create/Change payloads.

## Changes

1. **Align the Display API configuration**
   - Keep method `GET`, status Active, and endpoint `/dam/func_location/funloc?sap-client=300`.
   - Keep the endpoint host/client overrides empty so the active DEV SAP system supplies `http://10.150.1.21:8103` and client `300` globally.
   - Add all 27 supplied response fields to API Settings and store the supplied array as the response preview.
   - Keep the GET request body empty; no request payload was supplied or required for this endpoint.

2. **Normalize the complete SAP response**
   - Parse the flat JSON array and map all supplied keys: `TPLNR`, `EQART`, `START_FROM`, `IWERK`, `KTX01`, `SWERK`, `STORT`, `BEBER`, `LGWID`, `KOSTL`, `BUKRS`, `TPLKZ`, `FLTYP`, `TPLMA`, `ACQUISVAL`, `CURRENCY`, `CONSTYEAR`, `CONSTMONTH`, `ABCINDIC`, `SORTFIELD`, `PLANGROUP`, `CATPROFILE`, `READ_CRNAM`, `READ_CRDAT`, `POSNR`, `EQINSTALL`, and `EQUIPMENT`.
   - Preserve numeric values such as `ACQUISVAL: 0` safely during normalization.
   - Map `IWERK` to Maintenance Planning Plant and `SWERK` to Planning Plant, matching the existing Create/Change contract.
   - Preserve compatibility with response aliases already supported by the application.

3. **Keep the existing display and edit flow working**
   - Continue using the normalized rows for the existing table, filters, charts, counts, refresh, and retry behavior without changing the layout.
   - Pass the complete selected row into the Edit Functional Location screen so all available SAP values populate their matching fields, including ABC indicator, sort field, planner group, catalog profile, acquisition value, position, installation flag, and installed equipment.
   - Treat an HTTP 2xx array response, including an empty array, as a successful request; retain clear errors for non-2xx responses, malformed JSON, and middleware/network failures.

4. **Verification**
   - Verify the saved Display API has the GET contract, 27 field mappings, inherited DEV host/client, and supplied response preview.
   - Test normalization with the supplied two-row response, including `0000-00-00`, `ACQUISVAL: 0`, and `EQINSTALL: "X"`.
   - Confirm the Functional Locations screen loads the rows and that selecting one opens Edit with the corresponding live SAP details.
   - Confirm Create Functional Location, Change Functional Location, and all unrelated APIs remain unchanged.

## Technical scope

- Update the Display Functional Locations API record in the backend configuration.
- Update `src/lib/sapFunctionalLocations.ts`, the Functional Location type, and the Display API metadata/defaults in `src/pages/SapIntegration.tsx`.
- Touch `src/pages/CreateFunctionalLocation.tsx` only if needed to consume newly normalized fields; do not change its create/change request contracts.
