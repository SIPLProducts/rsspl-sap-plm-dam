# SAP-style Notification header

## Scope
- Match the supplied SAP reference above the Notification tabs:
  - **Notification**: number, notification type, and short description together on one row.
  - **Notific. Status**: returned SAP status text on a separate row beneath it.
  - Keep Order underneath, consistent with the reference.
- Use aligned labels and compact read-only field-style values, adapting to smaller screens without overlap. Preserve the existing application theme, toolbar, remaining form layout, and tabs.
- Do not copy the screenshot's example number, type, description, or status values.

## Dynamic values
- Use the selected record's API-returned notification number and existing API/user-driven type and description. Do not change identifier formatting in requests or navigation.
- Resolve status text from the existing API response and configured field mappings. First verify the available status fields; the screenshot alone does not establish the API field name.
- Display returned status text unchanged, including multiple status codes and their order. Do not translate it into invented labels or use list-generated defaults.
- Do not display a write-result flag such as TRUE/FALSE as notification status. Leave the field blank when no genuine status text is available; do not add API calls or hardcoded sample statuses.
- Keep Create values blank when not supplied, and retain the existing Edit preview and background refresh behavior.

## Technical details
- Limit changes to the Notification Create/Edit header presentation and a read-only value resolver if needed. The current header displays all summary fields horizontally and includes generic STATUS as a fallback; replace this presentation without altering form/request state.
- Preserve Create/Change templates, hidden field values, validation, Save safeguards, CSRF, action transports, and all other screens.

## Verification
- Test API number/status mapping, missing values, response flags, and multiple SAP status codes with controlled responses.
- Verify Create/Edit header layout and unchanged tabs, edits, and single-save request behavior; confirm refreshed values read back correctly.
- Run relevant regressions and check the preview for errors. Do not perform live SAP writes.