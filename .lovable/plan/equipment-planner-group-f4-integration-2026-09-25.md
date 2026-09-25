# Equipment Planner Group F4 Integration

## Goal
Replace the Equipment screen’s Planner Group free-text field with a live SAP F4 selector, without changing Equipment create, edit, validation, or save behavior.

## Implementation
- Load Planner Group options from the existing active F4 API configuration using the shared F4 helper with the `ingrp` response key.
- Display non-empty options dynamically as `value - description`, such as `001 - Others`, in SAP response order; do not add static fallback values.
- Add field-specific loading, failure, and retry states consistent with the Equipment screen’s existing EQART, SWERK, ABCKZ, and KOSTL selectors.
- Preserve the current or loaded edit value if it is absent from the latest F4 response.
- Keep `form.plannerGroup` as the field state and continue submitting only its SAP code through the existing `PLANGROUP` property for both Create and Change requests.

## Verification
- Extend the shared F4 parsing tests for `INGRP`, including blank-entry filtering and case-insensitive response keys.
- Verify the Equipment Create and Change selector behavior with a mocked live-response shape, including option display, selection, edit-value preservation, and unchanged payload mapping.
- Confirm the preview compiles without errors and no unrelated Equipment functionality changes.

## Technical Scope
Only the Equipment Planner Group selector and its focused F4 tests will change. The shared API configuration, connection details, other fields, and unrelated screens remain untouched.
