# Integrate Structure Indicator (TPLKZ) F4

## Scope

- Keep the existing Create and Change Functional Location screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **Structure Indicator (TPLKZ)** free-text field with a dynamic selector.
- Reuse the existing active **F4s for Functional location** GET configuration, including its inherited SAP system, middleware URL, headers, authentication, proxy secret, and timeout. No connection details or Structure Indicator values will be hardcoded.

## Behavior

- Load options dynamically from the `tplkz` section of the existing F4 response through the shared Functional Location F4 loader.
- Display each option as `value - text`, including the supplied `A - Structure A` and `B - Structure B`, in SAP response order.
- Store and submit only the selected SAP value through the existing `category` state and `TPLKZ` payload property for both Create and Change.
- Preserve a prefilled TPLKZ value in Change mode if it is absent from the latest F4 response.
- Give TPLKZ its own loading state and retryable error without blocking the rest of the form or Save action.
- Leave the supplied `editm` metadata untouched; the request is limited to selecting and submitting the TPLKZ value, and the current form does not apply structure masks to the Functional Location label.

## Verification

- Extend focused F4 tests for the supplied TPLKZ values, descriptions, SAP ordering, case-insensitive keys, and compatibility with the additional `editm` property.
- Verify the live selector on both Create and Change Functional Location screens.
- Confirm Create and Change still submit only the selected code in `TPLKZ` and retain their existing payload shapes.
- Run the focused Functional Location F4 and payload tests plus type validation.

## Confirmed current state

- Structure Indicator is currently a free-text input backed by `category`.
- Create and Change already submit `category` through the existing `TPLKZ` property.
- Change mode already prefills `category` from `StructureIndicator` or `TPLKZ` in the loaded SAP record.
- The shared F4 helper already supports dynamic field names, case-insensitive keys, direct arrays, and standard wrapped responses.

## Files

- Update `src/pages/CreateFunctionalLocation.tsx`.
- Extend `src/test/sapFunctionalLocationF4.test.ts`.
- Leave the shared F4 helper, API Settings, and SAP create/change modules unchanged.
