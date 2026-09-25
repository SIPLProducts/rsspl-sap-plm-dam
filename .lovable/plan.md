# Equipment Catalog Profile F4 Integration

## Goal
Replace the Equipment screen’s Catalog Profile (RBNR) text field with a live selector populated from the existing configured F4 API, without changing other Equipment behavior.

## Implementation
- Reuse the shared F4 loader with the `rbnr` field key; do not hardcode connection details or catalog values.
- Display each returned option as `code - description` in SAP response order, including values such as `$$-OSS-SM - R/3 Notifications` and `000000001 - General Catalog Profile`.
- Add independent loading, failure, and Retry states for Catalog Profile so failures do not affect other fields.
- Preserve blank fields and loaded Change values; if an existing value is absent from the latest F4 response, keep it available and selected.
- Keep the existing form state and Create/Change payload behavior unchanged: only the selected code continues to be sent through `CATPROFILE`.

## Verification
- Add focused RBNR response tests covering SAP ordering, case-insensitive keys, and blank-option filtering through the shared parser.
- Verify the Equipment screen with a representative F4 response: options display correctly, selection updates the field, and an existing value is preserved.
- Confirm focused tests and the preview build complete successfully.

## Technical details
The configured shared F4 parser accepts arbitrary field keys and already filters blank values. The scoped Equipment form change will follow the existing Planning Plant and other SAP selector patterns, replacing only the current RBNR input control.
