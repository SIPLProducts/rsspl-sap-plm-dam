# Equipment Company Code F4 Integration

## Goal
Replace the Equipment screen’s Company Code free-text field with a live SAP F4 selector, without changing Equipment create, edit, validation, or save behavior.

## Implementation
- Load Company Code options from the existing active F4 API configuration through the shared F4 helper using the `bukrs` response key.
- Display non-empty options dynamically as `value - description`, including values such as `0001 - SAP A.G.` and `0MB1 - IS-B Musterbank Deutschl.`, in SAP response order.
- Add field-specific loading, failure, and retry states consistent with the Equipment screen’s existing live selectors.
- Preserve the current Create default and any loaded Change value when it is absent from the latest F4 response.
- Keep `form.companyCode` as the field state and continue submitting only its SAP code through the existing `COMP_CODE` property for both Create and Change requests.

## Verification
- Reuse the existing shared BUKRS parsing coverage for SAP ordering and case-insensitive response keys, adding only focused coverage if the Equipment integration exposes an untested behavior.
- Verify Create and Change selector behavior with the supplied response shape, including labels, selection, edit-value preservation, and unchanged payload mapping.
- Confirm the preview compiles without errors and no unrelated Equipment functionality changes.

## Confirmed Current State
- Company Code is currently a free-text field backed by `form.companyCode`, with a Create default of `1710`.
- Both Equipment Create and Change requests currently submit this value through `COMP_CODE`.
- The shared F4 parser already extracts BUKRS options, filters blank values, preserves SAP order, and supports case-insensitive keys.

## Technical Scope
Only the Equipment Company Code selector and any directly necessary focused tests will change. The shared API configuration, connection details, payload structure, other fields, and unrelated screens remain untouched.
