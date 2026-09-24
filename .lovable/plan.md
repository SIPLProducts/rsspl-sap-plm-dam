# Integrate Work Center (ARBPL) F4

## Scope

- Keep the existing Work Center list, Create and Change screens, validation, payloads, save behavior, and unrelated functionality unchanged.
- Replace only the editable **Work Center (ARBPL)** field on Create Work Center with a dynamic selector.
- Keep ARBPL read-only on Change Work Center because it is part of the record identity used to load and update the selected Work Center.
- Reuse the existing active **F4s for Functional location** GET configuration that supplies `arbpl`, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No connection details or Work Center values will be hardcoded.

## Behavior

- Load options dynamically from the `arbpl` section of the existing F4 response using the shared F4 loader.
- Display each non-empty option as `value - text`, including `3750EL - Electrical Department` from the supplied response.
- Ignore the supplied blank option because it cannot be selected by the existing selector component.
- Store and submit only the selected SAP value through the existing `header.arbpl` field; the Create payload remains otherwise unchanged.
- Preserve the existing required-field validation for ARBPL and WERKS.
- Show an independent loading state and retryable error for ARBPL without blocking the other fields or Save action.

## Verification

- Extend the focused F4 tests for ARBPL extraction, description, case-insensitive keys, SAP ordering, and blank-value filtering without static fallbacks.
- Verify Create Work Center displays the live ARBPL choices and sends only the selected code.
- Verify Change Work Center still loads its existing ARBPL value as read-only and its PUT payload is unchanged.
- Run the focused Work Center and F4 tests plus type validation.

## Confirmed current state

- ARBPL is currently a free-text field on Create Work Center.
- ARBPL and WERKS become read-only on Change Work Center.
- Both Create and Change already submit the field as `arbpl`.
- The shared F4 helper can extract any named response section, including `arbpl`, from direct or wrapped responses with case-insensitive keys.

## Files

- Update `src/pages/CreateWorkCentre.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts` for the shared ARBPL response parsing.
- Leave the API configuration, shared F4 helper, Work Center list, and SAP create/change modules unchanged.
