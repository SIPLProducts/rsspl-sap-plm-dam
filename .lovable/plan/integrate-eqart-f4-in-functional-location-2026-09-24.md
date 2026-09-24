# Integrate EQART F4 in Functional Location

## Scope

- Keep the current Create and Change Functional Location screens, payloads, save behavior, field order, and all unrelated features unchanged.
- Replace only the free-text **Type of Technical Object (EQART)** control with a dynamic selector backed by the existing active **F4s for Functional location** API configuration.

## Implementation

1. Add a focused Functional Location F4 helper that:
   - resolves the active `F4s for Functional location` GET configuration through the existing global SAP System and Middleware settings;
   - therefore reuses the configured URL, SAP client, headers, Basic Authentication, proxy secret, and timeout without hardcoding credentials or values;
   - accepts the supplied direct-array response and standard wrapped response formats;
   - safely extracts `eqart` case-insensitively and normalizes every returned item to its SAP `value` and display `text`;
   - preserves the API order, filters malformed entries, and does not substitute static fallback options.

2. Update the Functional Location form to load EQART options from that helper and render them in the existing field position:
   - display each option as `value - text`, such as `AC - AC Unit`;
   - store and submit only the SAP `value` (`AC`, `AHU`, and future live values) in the existing `EQART` payload field;
   - preserve a prefilled EQART value in Change mode, including a value not present in the latest list;
   - show a loading state while values are being fetched and a clear retryable error if the F4 request fails, without blocking the rest of the form or Save flow.

3. Add focused tests covering:
   - the supplied response structure;
   - direct and standard wrapped responses;
   - dynamic option ordering and labels;
   - malformed or absent `eqart` data;
   - preservation of the selected SAP code with no hardcoded option list.

4. Verify Create and Change Functional Location in the browser, confirming the live EQART choices appear and Save continues to send the unchanged Functional Location payload shape.

## Confirmed current state

- The Functional Location screen currently renders EQART as a free-text input.
- The active backend configuration is named **F4s for Functional location**, uses `GET`, and points to `/dam/f4_help/f4help?sap-client=300`.
- The existing Functional Location Save flow already sends the selected field value as `EQART` for both Create and Change.
