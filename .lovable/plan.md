# SAP-style Equipment table for Functional Locations

## Goal
Match the Equipment section in the supplied SAP reference while preserving the existing Functional Location screen, filters, charts, navigation, and live API integration.

## Changes
- Keep Functional Location fields in the existing dynamic location table instead of flattening nested equipment items into repeated columns.
- Preserve each live `EQUIPMENT` array as equipment rows associated with its Functional Location.
- Add a compact Equipment section for each location that has equipment, styled to reflect the SAP reference:
  - ordered row position
  - Equipment
  - Sb-Eq
  - Description
  - EqmtType
  - Mfr
  - Model, when returned
- Use the actual SAP response for every cell. Treat SAP checkbox-style values as visual checkbox states where appropriate; do not invent missing values.
- Derive additional equipment columns from any extra keys returned by SAP and append them automatically, so future response fields remain visible.
- Use SAP-style labels for recognized equipment keys and active API field labels when configured; generate readable labels for unknown keys.
- Keep the location link/edit navigation and all current loading, empty, error, refresh, search, and filter behavior unchanged.

## Technical details
- Extend the Functional Location response normalizer to retain nested equipment as structured row data while continuing to retain the complete raw SAP response.
- Separate location-column discovery from equipment-column discovery so nested arrays do not become indexed columns such as `EQUIPMENT[0].DESCRIPTION`.
- Render the equipment rows in a horizontally scrollable, dense table with stable column widths and responsive behavior matching the existing design system.
- Add regression tests covering equipment row extraction, SAP column ordering and labels, checkbox values, extra dynamic keys, multiple locations, and locations without equipment.

## Verification
- Run the focused Functional Location tests and the full automated test suite.
- Confirm the preview build is healthy.
- Exercise the Functional Location screen using the supplied nested SAP response and visually verify the Equipment layout at desktop and mobile widths.

## Scope protection
- No API endpoint, middleware, request payload, or backend changes.
- No changes to Functional Location Create/Change, Equipment screens, or any unrelated screen.
- No hardcoded equipment records or cell values.
