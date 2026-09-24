# Integrate Company Code (BUKRS) F4

## Scope

- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **Company Code (BUKRS)** free-text field with a dynamic selector.
- Reuse the existing active **F4s for Functional location** GET configuration, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No connection details or company codes will be hardcoded.

## Behavior

- Load `bukrs` options through the existing Functional Location F4 helper, which supports case-insensitive keys, direct arrays, and standard wrapped responses.
- Display each option as `value - text`, including the supplied values `0001 - SAP A.G.` and `0MB1 - IS-B Musterbank Deutschl.`.
- Store and submit only the selected SAP value in the existing `BUKRS` payload property for both Create and Change.
- Preserve a prefilled BUKRS value in Change mode even if it is absent from the latest F4 response.
- Give BUKRS its own loading state and retryable error without blocking the rest of the form or Save action.

## Verification

- Extend the focused F4 tests for BUKRS extraction, descriptions, SAP ordering, case-insensitive keys, and no static fallback values.
- Verify the selector on both Create and Change Functional Location screens and confirm the existing request payload shape remains unchanged.

## Confirmed current state

- Company Code is currently a free-text input backed by `companyCode`.
- Create and Change currently submit that value through the existing `BUKRS` payload property.
- EQART, IWERK, SWERK, ABCKZ, and FLTYP already use the same live Functional Location F4 endpoint and provide the loading, retry, display-label, and edit-value preservation pattern.
- The supplied F4 response exposes BUKRS under `bukrs` with `value` and `text` entries.

## Files

- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared F4 helper, API configuration, and SAP create/change modules unchanged.
