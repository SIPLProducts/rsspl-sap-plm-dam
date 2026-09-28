# Fix Functional Location creation ACTION error

## Diagnosis

SAP is rejecting the create request with `ACTION is Mandatory. Use FETCH or CREATE`.

The active Create Functional Location setup contains the existing 27 payload fields but no `ACTION` field, and the current request formatter only forwards those 27 fields. As a result, saving the form sends no `ACTION` value even though SAP now requires one.

## Plan

1. Add `ACTION` to the active Create Functional Location API setup and request template, with the create operation configured as `CREATE`.
2. Update the Functional Location request formatter to preserve configured request fields, including `ACTION`, instead of dropping fields that SAP adds to the active API contract.
3. Keep the current form fields, F4 selectors, edit behavior, endpoint, authentication, and unrelated features unchanged.
4. Add focused tests proving Create sends `ACTION: "CREATE"`, all existing values remain intact, and Change continues using its existing `CHANGE` payload.
5. Verify the save flow in the preview and confirm the SAP response is displayed correctly.

## Technical details

- Apply the API-setting update through a database migration.
- Treat the configured request template as the source of truth so future required SAP fields are not silently omitted.
- Do not expose `ACTION` as another visible form field because its value is determined by the Create operation.
