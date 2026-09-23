# Update Change Functional Location API

Replace only the Change Functional Location contract with the supplied SAP PUT endpoint, complete request shape, and response handling while preserving the existing Functional Location display, create, edit screen, navigation, and unrelated APIs.

## Verified current state

- The active DEV SAP system is configured with base URL `http://10.150.1.21:8103` and client `300`.
- The active Change Functional Location entry already uses `PUT /dam/func_location/funloc?sap-client=300`, but it still has a stale endpoint-level SAP client value of `100`, an older 14-field mapping, and an outdated response preview.
- The saved request template already shows the supplied 27-key `CHANGE` body, but the live edit flow currently sends only 24 keys; `CURRENCY`, `CONSTMONTH`, and `READ_CRNAM` are missing.
- The response parser reads the first array item and already recognizes `NUMBER: "200"` and an “updated successfully” message. `STATUS: "SUCCESS"` is not yet handled explicitly.

## Changes

1. **Update the Change API configuration only**
   - Keep method `PUT`.
   - Use the active DEV base URL `http://10.150.1.21:8103` through the existing global SAP system configuration.
   - Keep endpoint `/dam/func_location/funloc?sap-client=300`.
   - Remove the stale endpoint-level client override so client `300` is inherited consistently.
   - Replace the field metadata, request template, and response preview with the supplied 27-key contract.

2. **Send the complete wrapped request**
   - Preserve the exact `{ "CHANGE": { ... } }` structure.
   - Send all 27 keys in the supplied order, including `CURRENCY`, `CONSTMONTH`, and `READ_CRNAM`.
   - Continue taking existing editable values from the selected Functional Location form and formatting dates as `YYYYMMDD`.
   - Send fields without corresponding inputs as empty strings; do not introduce hardcoded sample values into live requests.

3. **Handle success and errors correctly**
   - Parse `MSGTXT`, `NUMBER`, and `STATUS` from the first response-array item.
   - Explicitly recognize `STATUS: "SUCCESS"` and `NUMBER: "200"` as success.
   - Preserve HTTP status checks and surface SAP error messages through the existing notification behavior for unsuccessful business responses, malformed responses, network failures, and non-2xx responses.

4. **Keep API Settings aligned**
   - Update the Change Functional Location field list and default tester request/response so API Settings uses the same 27-key contract as the edit screen.
   - Leave Create and Display Functional Location settings and behavior unchanged.

5. **Verification**
   - Confirm the generated PUT body contains exactly the 27 supplied keys under `CHANGE` and uses form values rather than saved samples.
   - Confirm the supplied success response triggers the existing success notification.
   - Confirm SAP error and transport-failure responses trigger the existing error notification.
   - Confirm Functional Location display/create flows and unrelated APIs remain unchanged.

## Technical scope

- Update `src/lib/sapFunctionalLocationChange.ts`.
- Update only the edit payload branch in `src/pages/CreateFunctionalLocation.tsx`.
- Align Change Functional Location defaults/testing metadata in `src/pages/SapIntegration.tsx`.
- Update only the existing Change Functional Location record in the backend configuration.
