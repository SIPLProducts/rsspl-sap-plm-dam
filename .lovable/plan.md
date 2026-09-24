# Equipment ABC Indicator F4 integration

## Scope
- Replace only the Equipment screen’s ABC Indicator free-text control with a live selector.
- Load `ABCKZ` options through the existing active F4 API configuration and shared SAP proxy flow.
- Display each non-empty SAP option as `value - description`, preserving the response order (for example, `1 - High` and `2 - Medium`).

## Preserve existing behavior
- Keep `form.abcIndicator` as the selected SAP code and continue sending it unchanged through the existing `ABCINDIC` property for both Create and Change Equipment requests.
- Preserve an Equipment’s currently loaded edit value even when it is absent from the latest F4 response.
- Keep all other Equipment fields, validation, QR details, navigation, and SAP operations unchanged.

## Loading and failure behavior
- Give this selector its own loading state.
- Show the existing retry pattern if the configured API cannot load, without substituting hardcoded options.

## Verification
- Extend focused F4 coverage for the Equipment ABCKZ response and code-only payload preservation.
- Verify Create and Change Equipment selector behavior with a browser mock of the supplied SAP response because the live SAP host is not reachable from the preview.
- Run the relevant checks and confirm no unrelated Equipment behavior changed.

## Technical details
- Reuse `fetchFunctionalLocationF4Options('abckz')`; its parser already supports case-insensitive keys, wrapped responses, SAP order, and blank-value filtering.
- Limit the screen change to `CreateEquipment.tsx` and add only focused tests where needed.
