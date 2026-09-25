# Functional Location Work Center F4

## Goal
Convert **Work Center (LGWID)** on the Functional Location create/change screen from free text to a live selector populated by the configured F4 API.

## Implementation
- Reuse the existing Functional Location F4 connection and request settings; request the supplied `arbpl` response collection for Work Center values.
- Display each non-empty option as `value - text`, preserving SAP response order (for example, `3750EL - Electrical Department`).
- Keep the selected code in the existing Work Center state so Create and Change continue sending the unchanged `LGWID` payload property.
- Preserve loaded Change values that are not present in the current F4 response by keeping them available in the selector.
- Add independent loading, error, and retry behavior matching the other Functional Location F4 fields.

## Verification
- Extend focused F4 parsing coverage for blank filtering, SAP order, and case-insensitive `ARBPL`/option keys.
- Verify Create and Change retain the selected or previously loaded Work Center code in `LGWID`.
- Check the Functional Location screen with a representative F4 response and confirm no unrelated controls or behavior change.

## Technical scope
Only the Functional Location Work Center selector and its focused F4 tests will change. No static fallback values, connection details, or unrelated functionality will be added or modified.
