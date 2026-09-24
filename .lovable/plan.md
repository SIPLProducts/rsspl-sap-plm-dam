# Integrate Maintenance Plant (SWERK) F4

## Scope
- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **Maintenance Plant (SWERK)** free-text field with a dynamic selector.
- Reuse the existing active **F4s for Functional location** GET configuration, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No connection details or plant values will be hardcoded.

## Behavior
- Load `swerk` options through the existing Functional Location F4 helper, which already supports case-insensitive keys, direct arrays, and standard wrapped responses.
- Display each option as `value - text`, including the supplied values such as `0001 - Werk 0001` and `3000 - HO-Re Sustainability Limited`.
- Store and submit only the selected SAP value in the existing `SWERK` payload property for both Create and Change.
- Preserve a prefilled SWERK value in Change mode even if it is absent from the latest F4 response.
- Give SWERK its own loading state and retryable error without blocking the rest of the form or Save action.

## Verification
- Extend the focused F4 tests for SWERK extraction, descriptions, SAP ordering, case-insensitive keys, and no static fallback values.
- Verify the selector on both Create and Change Functional Location screens and confirm the existing request payload shape remains unchanged.

## Files
- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared API configuration, F4 helper, and SAP create/change modules unchanged.
