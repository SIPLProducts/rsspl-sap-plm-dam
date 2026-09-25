# Work Center Plant (WERKS) F4 integration

## Goal
Connect both Plant (WERKS) fields on the Work Center create/change screen to the existing F4 API, using the `swerk` values shown in the supplied response.

## Implementation
- Reuse the shared F4 loader with the `swerk` key; do not hardcode API settings, connection details, or plant options.
- Load one shared Plant option list and use it for both **Work Centre Details → Plant (WERKS)** and **Capacity → Plant (WERKS)**.
- Display each option as `value - text` in SAP response order, including `0001 - Werk 0001` and `3000 - HO-Re Sustainability Limited` when returned.
- Add an independent Plant loading state and retryable error without affecting the existing Work Center and Cost Center selectors.
- Preserve each field’s current value when it is absent from the latest F4 response.
- Keep the header Plant locked during Change mode, as it currently identifies the loaded Work Center; its value will still be visibly represented by the selector.

## Preserved behavior
- Continue storing and submitting only the selected plant code through the existing `header.werks` and `item.werks` values.
- Keep Create and Change request shapes unchanged: `werks` remains in the header and capacity item, including the existing `CHANGE` wrapper for updates.
- Preserve validation, record loading, save behavior, ARBPL/KOSTL selectors, field order, and all unrelated functionality.

## Verification
- Verify both Plant selectors load the shared `swerk` options and update their own values independently.
- Verify current or loaded values remain available when absent from the F4 response.
- Verify the header Plant remains locked in Change mode while the Capacity Plant remains selectable.
- Confirm focused F4 tests, type checks, preview build, and create/change screen behavior pass without regressions.

## Technical details
The scoped screen change is in `src/pages/CreateWorkCentre.tsx`, following its existing ARBPL and KOSTL selector pattern. The shared parser already supports case-insensitive response keys, SAP ordering, and blank-value filtering; focused tests will only be extended if WERKS-specific coverage is missing.
