# Functional Location Catalog Profile F4 Integration

## Goal
Replace the Functional Location screen’s Catalog Profile (RBNR) text field with a live selector populated from the existing configured F4 API, without changing other Functional Location behavior.

## Implementation
- Reuse the shared F4 loader with the `rbnr` field key; do not hardcode connection details or catalog values.
- Display returned options as `code - description` in SAP response order, including values such as `$$-OSS-SM - R/3 Notifications` and `000000001 - General Catalog Profile`.
- Add independent loading, failure, and Retry states for Catalog Profile so other fields remain unaffected.
- Preserve a blank Create value and any loaded Change value; if an existing value is absent from the latest response, keep it available and selected.
- Keep the current form state and both Create/Change payloads unchanged: the selected code continues to be sent through `CATPROFILE`.

## Verification
- Reuse the existing focused RBNR parser coverage for ordering, case-insensitive response keys, and blank filtering.
- Verify the Functional Location Create and Change experiences with a representative F4 response: options display correctly, selection updates the field, and loaded values remain available.
- Confirm focused tests and the preview build complete successfully.

## Technical details
The shared parser already supports the supplied `rbnr` response and filters empty option values. The scoped change is limited to `CreateFunctionalLocation`: add Catalog Profile option/loading/error state following its existing SAP selector pattern, then replace only the current RBNR input control.
