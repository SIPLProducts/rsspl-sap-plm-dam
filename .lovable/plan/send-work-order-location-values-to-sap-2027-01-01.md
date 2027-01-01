# Send Work Order Location values to SAP

## Goal
Include the current Location values in both Create and Change Work Order requests:
- `ABCINDIC` — ABC Indicator.
- `SORTFIELD` — Sort Field.

Keep other fields, screens, validations, and API behavior unchanged.

## Implementation
1. Connect the existing ABC Indicator and Sort Field inputs to one explicit extraction of their current values. Preserve their layout and existing editing controls.
2. In Create, place both keys in the existing header payload, inside the configured root when one exists. User-entered values, including intentional blanks, override template values. Support older templates that do not contain these two keys.
3. In Change, include both keys in the existing header for both supported formats: row-shaped requests and itemized requests. Preserve the configured envelope, array shape, and all operation/component/service behavior.
4. Translate the existing screen aliases (`ABCKZ` and `EQFNR`) to the requested write keys without renaming unrelated bindings or removing existing payload fields.
5. Preserve loaded Location values when untouched in Change. Continue reading ABC Indicator from fetched `ABCIND` and existing response aliases; send it as `ABCINDIC`. Sort Field reads and writes `SORTFIELD`. Explicit user clears must stay blank rather than being restored from the fetched response or a template.
6. Extend existing Change header readback checks for these two fields so SAP ignoring an edit does not produce a verified-success message. Do not retry or resend the request.
7. Leave Display read-only and unchanged. Leave the four Control response mappings and every other screen unchanged.

## Technical details
- Create currently overlays visible form values through `buildCreateWorkOrderPayload`; the Save call does not explicitly pass the two Location values.
- Change collects configured edits and screen drafts, but its alias translation does not currently map `ABCKZ`/`EQFNR` to the requested write keys.
- Add narrowly scoped Location value extraction and builder inputs rather than copying all screen-only drafts into requests.
- Add only `ABCINDIC` and `SORTFIELD` where missing. Preserve existing root keys, configured fields, SAP user ID handling, CSRF flow, response handling, and validations.
- Do not change stored API configurations, middleware, database schema, or endpoints.

## Verification
- Add tests for Create and both Change formats with user-entered values, older templates, conflicting template values, untouched fetched values, leading zeros, and explicit clears.
- Confirm the exact two keys reach the correct header and other payload values remain unchanged.
- Test Change readback matches and mismatches using the fetch aliases.
- Check actual Save requests in the running app using controlled SAP responses; make no live SAP writes.
- Run focused regression tests, check Create/Change Location editing and unchanged Display behavior, and confirm clean compilation.
