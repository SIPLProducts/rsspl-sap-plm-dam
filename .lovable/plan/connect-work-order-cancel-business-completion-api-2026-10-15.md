# Connect Work Order Cancel Business Completion API

## Confirmed scope
- The Cancel Business Completion button already exists, disabled and presentation-only, in the Selected Work Order panel on the list and in the Change Work Order header.
- You have now provided the API: PUT `http://10.150.1.21:8103/dam/workorder/order?sap-client=300` with body `{ "CANCELBUSINESSCOMPLETED": { "AUFNR": "<order number>" } }`, returning rows with `MSGTXT`, `NUMBER`, `STATUS`, `STATUS1`.
- Wire the existing buttons to this API. The order number always comes from the selected/displayed order — never hardcoded.

## Changes

### 1. Cancel Business Completion transport — new `src/lib/sapWorkOrderCancelBusinessComplete.ts`
- Resolve the config from API Settings: an **Active PUT** config whose endpoint matches `/dam/workorder/order` **and whose configured body template contains the `CANCELBUSINESSCOMPLETED` root key**. This keeps it separate from the Work Order Change PUT (CHANGE template) and the Technical Completion PUT (TECHCOMPLETED) on the same endpoint.
- Build the request by cloning the configured body template and overlaying the order number case-insensitively onto the configured `AUFNR` key — no hardcoded keys added, configured shape preserved.
- Send via the existing proxy transport with the standard CSRF pre-fetch (PUT rule).
- Interpret the business result from response rows: success when `STATUS` is `TRUE` / `NUMBER` is `200`; message taken verbatim from `MSGTXT`. No message means an uncertainty/failure result — never invent success.

### 2. Result popup
- Show the dynamic `MSGTXT` in the existing shared SweetAlert presenter (`showNotificationActionAlert`) as plain text with success/error icon and OK — no raw JSON, no fabricated messages.

### 3. Work Orders list (Display)
- Enable the Cancel Business Completion button when an order is selected. On click: confirmation dialog naming the order number, then one guarded request (double-submit blocked), result popup, then refresh the list. A failed refresh is reported as a separate warning, never as an action failure.

### 4. Edit screen (Change Work Order)
- Enable the header Cancel Business Completion button using the current order number. Same confirmation, guard, popup and readback behavior; unsaved form edits are not disturbed.

### 5. Tests and housekeeping
- New tests: config selection by `CANCELBUSINESSCOMPLETED` template key (PUT method, distinct from CHANGE/TECHCOMPLETED configs), payload built from template + dynamic order number, business-result interpretation (success, failure, empty body), popup shows `MSGTXT` verbatim, buttons stay disabled without a config/selection.
- Update `roadmap.md`.

## Preserve existing functionality
No changes to Release, Technical Completion, Business Completion, Equipment/Control Key lookups, Create/Change payloads, list filters/charts, CSRF handling, or any other action.

## Verification
- Run the full vitest suite and check the build log.
- Browser-check both screens: buttons enabled, confirmation, popup, no page errors. No live SAP writes from the sandbox — you confirm one real cancellation on your live system.
