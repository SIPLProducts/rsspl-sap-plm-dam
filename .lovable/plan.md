# Equipment Cost Center F4 integration

## Scope
- Replace only the Equipment screen’s Cost Center free-text control with a live selector.
- Load `KOSTL` options through the existing active F4 API configuration and shared SAP proxy flow.
- Display each non-empty SAP option as `value - description`, preserving SAP response order, including the supplied `3750010101`, `3750010102`, and `3750010103` values.

## Preserve existing behavior
- Keep `form.costCentre` as the selected SAP code and continue sending it unchanged through the existing `KOSTL` property for both Create and Change Equipment requests.
- Preserve the Create default `0017101701` and any loaded Change value when it is absent from the latest F4 response.
- Keep all other Equipment fields, validation, QR details, navigation, and SAP operations unchanged.

## Loading and failure behavior
- Give Cost Center its own loading state.
- Follow the existing retry pattern when the configured API cannot load, without adding hardcoded fallback options.

## Verification
- Reuse the existing focused KOSTL parser coverage, which already confirms SAP order, descriptions, and case-insensitive response handling.
- Verify the selector’s options and selection in the Equipment screen with a browser mock of the supplied SAP response because the live SAP host is not reachable from the preview.
- Run the focused checks and type validation, then confirm the preview build remains healthy.

## Technical details
- Reuse `fetchFunctionalLocationF4Options('kostl')` and the established Equipment EQART, SWERK, and ABCKZ selector pattern.
- Limit the screen change to `CreateEquipment.tsx`; no shared parser changes are currently required.
