# Integrate Work Order Display API

## Goal
Connect the Work Orders display screen to the configured live GET endpoint `/dam/orderlist/orderlist?sap-client=300` and show every configured or returned SAP field dynamically, while preserving the current screen design, filters, charts, refresh, create action, and row navigation.

## Current state confirmed
- The Work Orders screen currently maps SAP data into the existing Work Order model, but its table is fixed to ten columns.
- The saved **Get Work Orders** configuration already points to the supplied endpoint and contains the supplied response preview, but its two field mappings still use older parameter names.
- The saved endpoint has a placeholder host, while the active SAP System contains the supplied live host and client `300`; the current screen therefore rejects the display configuration instead of calling it.
- The existing lookup helper sends an order-number body with GET requests, whereas the supplied order-list endpoint is a bodyless GET returning an array.
- The supplied response contains 14 fields: `AUFNR`, `AUFART`, `AUFTEXT`, `ERDAT`, `GEWRK`, `PRIOK`, `INGPR`, `EQUNR`, `IWERK`, `TPLNR`, `MATNR`, `CO_MENGE`, `STATUS`, and `EQ_DESC`.

## Implementation
1. **Make the saved display configuration authoritative**
   - Update **Get Work Orders** to inherit the active SAP System host and credentials, retain the exact GET endpoint, and use client `300`.
   - Replace the two obsolete mappings with the supplied 14 response fields and their provided labels/types.
   - Keep endpoint, credentials, proxy URL, secret, timeout, and environment selection in API Settings rather than component code.

2. **Add a dedicated Work Order display adapter**
   - Resolve the active Work Order display configuration and call it as a bodyless GET through the existing SAP proxy.
   - Parse direct arrays and common proxy/OData wrappers safely.
   - Normalize the known business fields for the existing filters, badges, charts, and change-screen navigation while retaining each complete raw SAP row.
   - Map `AUFART` to order type, `AUFTEXT` to description, `GEWRK` to work center, `ERDAT` to created date, and preserve numeric values such as `CO_MENGE` without converting them to hardcoded defaults.

3. **Render all fields dynamically**
   - Build table columns from the active configuration first, then append any additional keys found in the live response so future SAP fields appear automatically.
   - Read values case-insensitively from the retained raw row and format blank, numeric, and complex values consistently.
   - Keep the order-number cell clickable and preserve the current badges for status and priority without hiding their original SAP data.

4. **Preserve existing screen behavior**
   - Keep search, all filters, charts, count cards, refresh, create permissions, saved-order merging, fallback behavior, and row navigation unchanged.
   - Retain the existing visual table treatment and horizontal scrolling for the expanded dynamic column set.
   - Show the existing loading/error/retry states without affecting unrelated screens.

5. **Verification**
   - Add focused tests for all 14 supplied keys, config-first ordering, automatic inclusion of unexpected response keys, response wrappers, normalization, and value formatting.
   - Browser-test initial loading, refresh, filtering, dynamic columns, and row navigation with the supplied response shape.
   - Confirm the full test suite and preview build remain clean.

## Technical details
- Keep normalized fields separate from the complete SAP response: normalized values continue powering existing behavior, while the raw row powers dynamic columns.
- Use the same configuration-plus-live-response column strategy already used by the Notification display screen.
- No API values, credentials, endpoint host, or response columns will be hardcoded into the Work Orders page.
