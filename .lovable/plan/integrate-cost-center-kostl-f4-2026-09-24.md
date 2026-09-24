# Integrate Cost Center (KOSTL) F4

## Scope

- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **Cost Center (KOSTL)** free-text field with a dynamic selector.
- Reuse the existing active **F4s for Functional location** GET configuration, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No connection details or cost centers will be hardcoded.

## Behavior

- Load `kostl` options through the existing Functional Location F4 helper, which supports case-insensitive keys, direct arrays, and standard wrapped responses.
- Display each option as `value - text`, including the supplied values `3750010101 - Hyd.MSW.Sol.Eng.Adm`, `3750010102 - Hyd.MSW.Sol.Eng.F&A`, and `3750010103 - Hyd.MSW.Sol.Eng.SCM`.
- Store and submit only the selected SAP value in the existing `KOSTL` payload property for both Create and Change.
- Preserve a prefilled KOSTL value in Change mode even if it is absent from the latest F4 response.
- Give KOSTL its own loading state and retryable error without blocking the rest of the form or Save action.

## Verification

- Extend the focused F4 tests for KOSTL extraction, descriptions, SAP ordering, case-insensitive keys, and no static fallback values.
- Verify the selector on both Create and Change Functional Location screens and confirm the existing request payload shape remains unchanged.

## Confirmed current state

- Cost Center is currently a free-text input backed by `costCenter`.
- Create and Change currently submit that value through the existing `KOSTL` payload property.
- The other integrated Functional Location selectors use the same live F4 endpoint and already provide the loading, retry, display-label, and edit-value preservation pattern.
- The supplied F4 response exposes KOSTL under `kostl` with `value` and `text` entries.

## Files

- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared F4 helper, API configuration, and SAP create/change modules unchanged.
