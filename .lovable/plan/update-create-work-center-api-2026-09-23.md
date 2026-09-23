# Update Create Work Center API

## Goal
Replace only the Create Work Center integration with the supplied POST contract while preserving Work Center display, edit/change, navigation, and all unrelated features.

## Changes
1. **Align the Create Work Center request**
   - Use `/dam/work_center/center?sap-client=300` with POST and continue inheriting the active SAP host, credentials, and middleware settings globally.
   - Update the create request model to include all 8 header fields and all 24 `items[]` fields from the supplied payload, in the supplied order and casing.
   - Correct the nested planner key from `PLANR` to `planr`.
   - Add the currently omitted capacity fields: `KAPTER`, `fork1`, `fork2`, `fork3`, `KAPNAME`, `KALID`, `VERSA`, `FORML1`, and `KOKRS`.
   - Preserve entered string values and the nested `items` array structure; do not add a wrapper object.

2. **Update the Create Work Center form without changing its design**
   - Keep the existing Work Centre Details and Capacity sections and their current layout.
   - Add inputs for the newly required payload fields and connect every existing input to its correct SAP key.
   - Keep the existing required validation for Work Center and Plant.

3. **Handle the supplied response contract**
   - Parse the response array fields `MSGV1`, `MSGV2`, `MSGTXT`, and `NUMBER`.
   - Treat `NUMBER: "200"` or the successful creation message as success.
   - Surface SAP rejection messages and transport errors through the existing feedback behavior without changing navigation or edit handling.

4. **Synchronize API Settings**
   - Update only the Create WorkCenter configuration with the supplied sample payload, response, POST method, endpoint, and generated 32 field mappings.
   - Keep the base URL and credentials inherited from the selected SAP system so environment switching still requires no code changes.
   - Leave Display Work Center, Change Work Center, and every other API configuration untouched.

5. **Verify the focused flow**
   - Add tests for the exact 8-header/24-item payload shape, key casing, response success, and SAP failure handling.
   - Verify Create Work Center submits the supplied structure and that existing Work Center display and edit screens remain operational.

## Technical details
- The current saved Create WorkCenter payload already matches the supplied 32-leaf template, but its field mappings are empty and the runtime create builder still emits the older 23-field contract.
- The implementation will update the runtime create builder, form bindings, sample metadata, and only the matching backend configuration row.
