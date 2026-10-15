# Connect Work Order Release API

## Confirmed scope
- The Release button already exists, disabled and presentation-only, on the Work Orders list toolbar (selected order) and the Edit screen header.
- You have now provided the Release API: POST `http://10.150.1.21:8103/dam/workorder/order?sap-client=300` with body `{ "release": { "aufnr": "<order number>" } }`, returning rows with `MSGTXT`, `NUMBER`, `STATUS`.
- Wire the existing buttons to this API. The order number always comes from the selected/displayed order — never hardcoded.

## Changes

### 1. Release transport — new `src/lib/sapWorkOrderRelease.ts`
- Resolve the Release API from API Settings: an **Active POST** config whose endpoint matches `/dam/workorder/order` **and whose configured body template contains the `release` root key**. This keeps it separate from the Equipment lookup (`AUTO`) and Control Key lookup (`KEY`) configs that share the same endpoint path.
- Build the request by cloning the configured body template and overlaying the order number case-insensitively onto the configured `aufnr` key — no hardcoded keys added, configured shape preserved.
- Send via the existing proxy transport with the standard CSRF pre-fetch (POST rule).
- Interpret the business result from response rows: success when `STATUS` is `TRUE` / `NUMBER` is `200`; message taken verbatim from `MSGTXT`. No message means an uncertainty/failure result — never invent success.

### 2. Result popup
- Show the dynamic `MSGTXT` in the existing shared SweetAlert presenter (`showNotificationActionAlert`) as plain text with success/error icon and OK — no raw JSON, no fabricated messages.

### 3. Work Orders list (Display)
- Enable the toolbar Release button when an order is selected. On click: confirmation dialog naming the order number, then one guarded request (double-submit blocked), result popup, then refresh the list. A failed refresh is reported as a separate warning, never as an action failure.

### 4. Edit screen (Change Work Order)
- Enable the header Release button using the current order number. Same confirmation, guard, popup and readback behavior; unsaved form edits are not disturbed.

### 5. Tests and housekeeping
- New tests: config selection by `release` template key, payload built from template + dynamic order number, business-result interpretation (success, "Already released", failure, empty body), popup shows `MSGTXT` verbatim, buttons stay disabled without a config/selection.
- Update `roadmap.md`.

## Preserve existing functionality
No changes to Equipment/Control Key lookups, Create/Change payloads, list filters/charts, CSRF handling, or any other action. Unconnected-state tooltips remain when no Release config exists.

## Verification
- Run the full vitest suite and check the build log.
- Browser-check both screens with a controlled Release response: confirmation, one request, popup with the exact `MSGTXT`, list refresh. No live SAP writes from the sandbox.
