# Work Order PUT Integration

## Goal
Connect the Work Order Change screen’s **Save** action to the configured PUT endpoint `/dam/workorder/order?sap-client=300`, using the uploaded 43-field request structure and SAP’s response dynamically while preserving the current screen and unrelated behavior.

## Implementation
1. Replace the current hardcoded 10-field `CHANGE` request builder with a configuration-driven PUT payload builder.
   - Start from the active Work Order PUT API body template.
   - Overlay the latest values shown on the Change screen.
   - Preserve every configured field, including operation and component values represented by the uploaded flat payload.
   - Do not insert sample/default SAP values into live requests.
2. Resolve the active PUT configuration by endpoint, method, and Work Order change/update name, inheriting the existing SAP system, authentication, headers, middleware URL, proxy secret, and timeout settings.
3. Keep the existing GET detail request for opening the Change screen, then map its live response into the existing header, Operations, and Components views.
4. Derive additional editable PUT fields from the active API configuration so required fields are not omitted, while retaining the existing layout and controls.
5. Parse SAP’s response array dynamically and use `MSGTXT`, `NUMBER`, and `STATUS` for success/error feedback without hardcoded response text.
6. Remove the Change flow’s local sample-payload fallback and local saved-row dependency; after a successful PUT, return to the existing live Work Order list.

## Validation
- Add focused tests for all 43 uploaded request keys, value overlay, configured-field preservation, PUT method selection, and dynamic response parsing.
- Verify the Change screen loads from GET, sends the configured PUT request through the middleware, displays SAP feedback, and leaves Create/List flows unchanged.
- Confirm tests, type checks, preview build, and the browser flow pass.

## Technical note
The uploaded request is a flat one-row JSON array rather than the current `{ "CHANGE": ... }` shape. The implementation will follow the active PUT API configuration exactly, including its configured root/array shape, instead of forcing the existing wrapper.
