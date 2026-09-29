# Integrate Work Order Detail GET API

## Goal
Connect the active Work Order GET endpoint to the existing Work Orders experience so an entered or selected order is fetched from SAP and displayed using the returned data, without changing the current layout or unrelated behavior.

## Current state confirmed
- An active **Work Order Ftech** GET configuration already targets `/dam/workorder/order?sap-client=300` with request body `{ "order": "210000000015" }`.
- The existing **Get from SAP** control currently reloads the separate Work Order list endpoint and only applies a local search filter; it does not call the detail endpoint.
- The supplied detail response contains header fields plus `OPERATIONS` and `COMPONENTS`, while the current detail page receives only list-row values and leaves those collections empty.

## Changes
1. **Use the configured detail endpoint**
   - Resolve the active GET configuration by endpoint/method rather than a hardcoded order value.
   - Send the order entered by the user as the configured JSON GET body through the existing authenticated SAP proxy flow.
   - Preserve the entered SAP order exactly, apart from safe whitespace cleanup; do not substitute sample values.

2. **Normalize the complete live response**
   - Support the supplied direct array response and existing common SAP wrappers.
   - Retain every returned header key and all operation/component row keys.
   - Map known values into the existing Work Order fields and tabs while preserving unknown response keys for dynamic display.

3. **Connect the existing Work Order interactions**
   - Make **Get from SAP** fetch the requested order from the detail API and show the returned record in the current Work Orders table.
   - When a Work Order row is opened, fetch its complete details by order number and populate the existing Order Details, Operations, and Components sections.
   - Keep the existing list refresh, filters, charts, create flow, change flow, loading states, and error/retry behavior unchanged.

4. **Dynamic fields without hardcoding response data**
   - Derive displayed header and nested table fields from the active API configuration plus the live response keys.
   - Keep configured labels/order first, append unexpected SAP keys automatically, and render blank/number/string values safely.
   - Do not use the uploaded example as runtime fallback data.

5. **Verification**
   - Add focused tests for request-body construction, direct/wrapped response parsing, complete header retention, and dynamic operation/component fields.
   - Verify the existing **Get from SAP** interaction and Work Order details screen against an intercepted representative SAP response.
   - Confirm the full test suite and preview build remain healthy.

## Technical notes
- Reuse the current SAP configuration inheritance, proxy headers, Basic Auth, and timeout behavior.
- Keep the Work Order list API (`/dam/orderlist/orderlist`) separate from the order-detail API (`/dam/workorder/order`).
- Update the existing Work Order architecture rule to document that detail views are hydrated from the live detail API and preserve the complete response.
