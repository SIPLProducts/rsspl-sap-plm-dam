# Functional Location Planner Group F4 Integration

## Goal
Replace the Functional Location screen’s Planner Group (PLANGROUP) free-text field with a live selector populated from the existing configured F4 API, without changing other Functional Location behavior.

## Implementation
- Reuse the shared F4 loader with the SAP response key `ingrp`; do not hardcode connection details or option values.
- Display non-empty options dynamically as `value - description` in SAP response order, such as `001 - Others`.
- Add independent loading, failure, and Retry states for Planner Group, consistent with the screen’s existing SAP selectors.
- Preserve a blank Create value and any loaded Change value; if an existing value is absent from the latest F4 response, keep it available and selected.
- Keep the existing Planner Group state and save mappings unchanged: the selected code continues to be sent through `PLANGROUP` for both Create and Change.

## Verification
- Reuse the existing focused INGRP parser coverage for blank filtering, ordering, and case-insensitive response keys.
- Verify Create and Change behavior with a representative F4 response: dynamic labels display correctly, selection updates the field, and existing values remain available.
- Confirm focused tests and the preview build complete successfully, with no unrelated screen changes.

## Technical scope
Only the Functional Location Planner Group control and its field-specific option-loading state will change. The shared API configuration, payload contracts, other fields, and unrelated screens remain untouched.
