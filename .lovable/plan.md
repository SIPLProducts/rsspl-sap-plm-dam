# Integrate Planner Group (INGRP) F4

## Scope

- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **Planner Group (PLANGROUP)** free-text field with a dynamic selector.
- Reuse the existing Functional Location F4 connection and shared loader, so its configured URL, SAP system, middleware, headers, authentication, proxy secret, and timeout remain unchanged. No connection details or Planner Group values will be hardcoded.

## Behavior

- Load options from the `ingrp` section of the existing F4 response.
- Display each non-empty option as `value - text`, including `001 - Others` from the supplied response.
- Ignore the supplied blank `value` entry because the shared F4 parser excludes options that cannot be selected.
- Store the selected SAP value in the existing `plannerGroup` state and continue submitting it through the existing `PLANGROUP` property for both Create and Change.
- Preserve a prefilled Planner Group value in Change mode even if it is absent from the latest F4 response.
- Give Planner Group its own loading state and retryable error without blocking the rest of the form or Save action.

## Verification

- Extend the focused F4 tests for INGRP extraction, descriptions, SAP ordering, case-insensitive keys, and blank-value filtering without static fallbacks.
- Verify the selector on both Create and Change Functional Location screens.
- Confirm Create and Change still send `PLANGROUP` with only the selected SAP value.

## Confirmed current state

- Planner Group is currently a free-text input backed by `plannerGroup`.
- Create and Change already submit this value as `PLANGROUP`.
- Both payload normalizers already recognize `INGRP` as an alias for `PLANGROUP`.
- The shared F4 helper already supports dynamic field keys and case-insensitive direct or wrapped responses.

## Files

- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared F4 helper, API Settings, and SAP create/change modules unchanged.
