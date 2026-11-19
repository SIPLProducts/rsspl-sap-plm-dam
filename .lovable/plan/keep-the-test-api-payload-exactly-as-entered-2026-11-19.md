# Keep the Test API payload exactly as entered

## What's wrong
The Test API request box is not saved by Save. It is a separate scratch box that gets refilled from other sources:
1. When a config opens (and after Save refreshes it), the box is refilled from the Request tab template or a built-in sample payload, so your typed payload is replaced.
2. When you press Send Request, for some APIs (Order Confirmation, Work Order, Notification, Functional Location, Equipment, Task List) the app reformats the body and writes the reformatted version back into the box.

## Fix
- Store the Test API payload with each API configuration, as a separate saved value. Save writes it exactly as typed (no reformatting).
- When an API configuration opens, show the saved Test API payload if one exists; otherwise keep today's behavior (template, then sample).
- Save no longer resets the Test API box.
- Send Request keeps the box text unchanged. The adjusted body is still what goes to SAP, so test results stay the same.
- The Request tab template, field mappings, and every screen that calls SAP stay untouched. The Test API payload is used only by the Test API tab.

## Technical details
- Migration: add nullable `test_request_body text` column to `sap_api_configs` (existing RLS/grants apply).
- `src/lib/sapConfig.ts`: map `testRequestBody` <-> `test_request_body` in `rowToConfig` / `configToRow`.
- `src/pages/SapIntegration.tsx`:
  - `saveConfig`: upsert `{ ...editingConfig, testRequestBody }`; do not touch `testRequestBody` state after save.
  - `openEdit`: if `cfg.testRequestBody?.trim()`, use it first; else existing fallback chain.
  - Send Request: remove the `setTestRequestBody(JSON.stringify(proxyPayload.body…))` write-backs; keep normalization of `proxyPayload.body`.
- Small test for row mapping round-trip of the test payload.
