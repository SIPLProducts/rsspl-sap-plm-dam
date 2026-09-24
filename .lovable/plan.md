# Integrate IWERK F4 in Functional Location

## Scope

- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only **Maintenance Planning Plant (IWERK)** from free-text entry to a dynamic selector.
- Reuse the existing active **F4s for Functional location** GET configuration, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No values or connection details will be hardcoded.

## Implementation

1. Load the `iwerk` options through the existing Functional Location F4 helper, which already reads response fields case-insensitively and supports direct arrays plus standard wrapped responses.
2. Display each option as `value - text`, including the supplied values such as `0001 - Werk 0001` and `3000 - HO-Re Sustainability Limited`.
3. Store and submit only the selected SAP value in the existing `IWERK` payload property for both Create and Change.
4. Preserve a prefilled IWERK value in Change mode even if it is absent from the latest F4 response.
5. Add an independent loading state and retryable error for IWERK without blocking the rest of the form or Save flow.
6. Extend focused tests to verify IWERK extraction, descriptions, SAP order, case-insensitive keys, and no static fallback values.
7. Verify Create and Change Functional Location in the browser and confirm the existing request payload shape remains unchanged.

## Confirmed current state

- The Maintenance Planning Plant field currently uses a free-text input backed by the value that is submitted as `IWERK`.
- EQART already uses the same live Functional Location F4 endpoint and provides the required loading, retry, display-label, and edit-value preservation pattern.
- The shared parser accepts a requested response key, so IWERK can reuse it without a separate API implementation.

## Files

- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared API configuration and all SAP create/change modules unchanged unless verification reveals a parser compatibility issue.
