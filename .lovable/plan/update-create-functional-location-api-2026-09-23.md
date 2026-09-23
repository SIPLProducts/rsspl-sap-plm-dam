# Update Create Functional Location API

Replace only the Create Functional Location contract with the newly supplied SAP endpoint, request shape, and response semantics while preserving the existing Functional Location display, edit flow, screen layout, navigation, and all unrelated APIs.

## Verified current state

- The active DEV SAP system is already configured with base URL `http://10.150.1.21:8103` and SAP client `300`.
- The active Create Functional Location entry is a `POST` to `/dam/func_location/funloc?sap-client=300`, but its saved endpoint metadata still contains a stale SAP client value and old sample response.
- The create screen currently sends 24 keys. It does not send `CURRENCY`, `CONSTMONTH`, or `READ_CRNAM`.
- The response parser already reads an array response and uses `MSGTXT`, `NUMBER`, and `STATUS`; success currently works when `NUMBER` is `200`, but `STATUS: "SUCCE"` is not explicitly recognized.

## Changes

1. **Update the Create API configuration only**
   - Keep method `POST`.
   - Use the active DEV base URL `http://10.150.1.21:8103` through the existing global SAP system configuration.
   - Keep endpoint `/dam/func_location/funloc?sap-client=300`.
   - Remove the stale endpoint-level client override so client `300` is inherited consistently.
   - Replace the stored request template and response preview with the newly provided 27-key request and array response contract.

2. **Send the complete request payload**
   - Preserve all currently mapped create values and date formatting.
   - Add `CURRENCY`, `CONSTMONTH`, and `READ_CRNAM` in the supplied key order.
   - Send these newly required contract keys as empty strings because the current screen has no corresponding inputs and the supplied example defines them as empty.
   - Continue taking every existing editable value from the current form; do not prefill or hardcode the supplied sample location ID.
   - Keep `STORT` and `BEBER` as empty compatibility fields, matching the existing screen behavior.

3. **Handle the new response**
   - Continue accepting the SAP array response.
   - Read `MSGTXT`, `NUMBER`, and `STATUS` from its first item.
   - Explicitly recognize `STATUS: "SUCCE"` and `NUMBER: "200"` as success, while preserving existing error detection and toast behavior.

4. **Verification**
   - Confirm the generated POST body contains all 27 keys in the expected shape and `START_FROM` remains `YYYYMMDD` when entered.
   - Confirm the provided success response produces the existing success notification.
   - Confirm the create screen still uses the configured middleware path and that display/edit Functional Location flows and unrelated APIs remain unchanged.

## Technical scope

- Update the Create Functional Location API record in the backend configuration.
- Update `src/lib/sapFunctionalLocationCreate.ts` and the create-only payload branch in `src/pages/CreateFunctionalLocation.tsx`.
- If the local middleware allowlist is used, update its example configuration to permit `10.150.1.21:8103`; no middleware request-flow changes are needed.
