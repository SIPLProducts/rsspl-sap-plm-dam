# Integrate ABC Indicator (ABCKZ) F4

## Scope

- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **ABC Indicator (ABCKZ)** free-text field with a dynamic selector.
- Reuse the existing active **F4s for Functional location** GET configuration, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No connection details or ABC values will be hardcoded.

## Behavior

- Load `abckz` options through the existing Functional Location F4 helper, which supports case-insensitive keys, direct arrays, and standard wrapped responses.
- Display each option as `value - text`, including the supplied values `1 - High` and `2 - Medium`.
- Store and submit only the selected SAP value in the existing ABC Indicator state and the existing `ABCINDIC` payload property for both Create and Change.
- Preserve a prefilled ABC Indicator value in Change mode even if it is absent from the latest F4 response.
- Give ABCKZ its own loading state and retryable error without blocking the rest of the form or Save action.

## Verification

- Extend the focused F4 tests for ABCKZ extraction, descriptions, SAP ordering, case-insensitive keys, and no static fallback values.
- Verify the selector on both Create and Change Functional Location screens and confirm the existing request payload shape remains unchanged.

## Confirmed current state

- ABC Indicator is currently a free-text input backed by `abcIndicator`.
- Create and Change currently submit that value through the existing `ABCINDIC` payload property.
- EQART, IWERK, and SWERK already use the same live Functional Location F4 endpoint and provide the loading, retry, display-label, and edit-value preservation pattern.
- The supplied F4 response exposes ABCKZ under `abckz` with `value` and `text` entries.

## Files

- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared F4 helper, API configuration, and SAP create/change modules unchanged.
