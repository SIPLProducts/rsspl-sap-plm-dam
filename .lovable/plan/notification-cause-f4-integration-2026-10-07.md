# Notification Cause F4 Integration

## Goal
Connect the Notification Cause rows to the configured SAP POST API and use the live F4 response to select a cause group, then a cause code.

## Changes
- Add a Notification Cause F4 helper that:
  - selects the active configured Notification POST endpoint rather than hardcoding the supplied URL;
  - starts from its saved body template and overlays `ACTION: FETCH`, `FETCH_TYPE: F4`, `FIELD: CAUSE`, and the current Notification Type as `QMART`;
  - sends the request through the existing SAP middleware flow;
  - validates the SAP status/message and normalizes the returned `groups` and nested `codes` dynamically.
- Update every Cause row in Notification Create and Change:
  - **Cause Code Group** becomes a selectable list populated from `groups`;
  - **Cause Code** becomes a dependent selectable list populated from the selected group's `codes`;
  - selecting a code automatically fills **CAUSE_CODE_TEXT** from the live `codeText` value;
  - changing the group clears an incompatible previously selected code and text;
  - existing values loaded from SAP remain visible even if they are not present in the current lookup response.
- Load the lookup using the entered/API Notification Type (`QMART`), with loading, retry, empty, and SAP error states that do not erase entered Cause rows.
- Preserve Item Sort Number, Cause Text, row add/delete behavior, Create/Change payload construction, configured key casing, and all unrelated Notification functionality.

## Technical details
- Keep the response mapping generic and case-insensitive for the supplied fields: `status`, `message`, `targetFields`, `groups`, `codeGroup`, `codeGroupText`, `codes`, `code`, and `codeText`.
- Use `targetFields` when supplied to determine which configured row keys receive the selected group, code, and text; fall back to the existing Cause row keys only when the response omits that metadata.
- Cache options per `QMART` during the page session to avoid repeated SAP calls for each Cause row.
- Add focused tests for request-template preservation, response normalization, group-to-code filtering, automatic text population, and malformed/error responses.
- Verify Create and Change screens in the browser with the supplied M1 response and confirm the final saved payload retains the selected SAP values.
