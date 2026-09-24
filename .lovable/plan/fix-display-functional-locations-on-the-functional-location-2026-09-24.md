# Fix Display Functional Locations on the Functional Location screen

The API Settings test returns HTTP 200 with each SAP record wrapped inside a `FUNCTIONAL_LOCATION` object. The Functional Location screen currently reads each outer wrapper as if it were the record itself, then removes it because `TPLNR` and `KTX01` are nested. This produces the incorrect “SAP returned no functional locations” result.

## Changes

1. **Match API Settings response handling**
   - Keep using the active **Display Functional Locations** configuration resolved from global SAP System and Middleware settings.
   - Keep the same configured URL, GET method, headers, Basic Authentication, proxy secret, timeout, and empty request body.
   - Update only the display-response parser to unwrap `FUNCTIONAL_LOCATION` before normalizing a row.
   - Preserve support for the existing direct-row response and standard wrappers (`d.results`, `value`, and `results`) so no currently supported response format regresses.

2. **Preserve dynamic display behavior**
   - Retain every field from the unwrapped SAP record in `SapFields`.
   - Continue deriving table columns and descriptions dynamically from the actual response and saved API field mappings.
   - Keep `TPLNR` links, filters, counts, charts, refresh/retry, loading, empty, and error states unchanged.
   - Do not add mock data, fixed records, credentials, URLs, headers, or field values.

3. **Verification**
   - Add focused tests for the exact `[{ "FUNCTIONAL_LOCATION": { ... } }]` response shape shown by API Settings.
   - Confirm direct arrays and existing wrapped response formats still normalize correctly.
   - Confirm zero and empty values remain preserved and all response fields remain available to the table.
   - Verify the live Functional Locations screen loads SAP rows instead of showing the empty result, while its existing interactions remain intact.

## Technical scope

- Update `src/lib/sapFunctionalLocations.ts` response normalization only.
- Extend `src/test/sapFunctionalLocations.test.ts` with wrapper-response coverage.
- No API Settings, database configuration, SAP System, Middleware, Create/Change Functional Location, navigation, or unrelated screen changes.
