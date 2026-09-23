# Update Change Work Center API

## Goal
Replace only the Change Work Center integration with the supplied PUT contract while preserving Work Center display, create, automatic loading, filters, charts, navigation, and all unrelated features.

## Changes

1. **Align the change request**
   - Continue using the active SAP system and middleware configuration, with `PUT /dam/work_center/center?sap-client=300`.
   - Build the exact `{ "CHANGE": { ... } }` request with the supplied 8 header fields and 24 `items[]` fields, preserving their order and casing.
   - Normalize `begda` and `endda` to SAP `YYYYMMDD` format while preserving the supplied time values.
   - Keep Work Center and Plant as read-only keys during editing.

2. **Update the Edit Work Center form**
   - Replace the current Language/Description-only edit section with the full capacity field set required by the new change payload.
   - Prefill header and capacity values from the selected Work Center’s live Display API response; fields absent from that response remain editable and empty.
   - Keep the existing screen structure, loading/retry behavior, Save/Cancel actions, and navigation unchanged.

3. **Handle the supplied response**
   - Parse `MSGV1`, `MSGV2`, `MSGTXT`, and `NUMBER` from the response array.
   - Treat `NUMBER: "200"` or the successful-change message as success, including the supplied response where `MSGV1` is empty.
   - Preserve exact SAP or middleware rejection messages in the existing feedback behavior.

4. **Synchronize API Settings**
   - Update only the existing Change Work Center entry with the supplied PUT endpoint, request example, response example, empty per-API SAP client override, and all 32 field mappings.
   - Keep host, credentials, and middleware inherited from the active global SAP System settings.
   - Leave Display Work Center, Create Work Center, and all other API entries unchanged.

5. **Verify the focused flow**
   - Add tests for the exact wrapped payload, key order/casing, date handling, successful response with empty `MSGV1`, and SAP business failures.
   - Verify the Edit Work Center screen loads live values, submits the new structure, and returns to the existing Work Centres screen after success.

## Technical details

- The saved Change Work Center request template already matches the supplied payload, but its field mappings currently describe an unrelated work-order payload and its separate SAP client override is `100`.
- The runtime change helper currently sends only `language` and `description` in `items[]`; it will be updated to the supplied 24-field capacity contract.
- The shared SAP configuration and middleware flow remain unchanged.
