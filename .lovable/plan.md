Plan to fix the Get Work Orders screen

1. Bind the correct request payload
- Update the Work Orders SAP fetch so it calls the active “Get Work Orders” API with this payload:

```json
{
  "order": "000001000043"
}
```

- Because the current API config is marked as GET, but this endpoint needs a request body, I will make the Work Orders fetch use the configured endpoint/auth/proxy settings but send the request as POST when a payload is required.

2. Normalize the SAP response into the Work Orders table
- Add/adjust mapping for your response fields:
  - `AUFNR` → Order Number
  - `AUART` → Order Type
  - `KTEXT` → Description
  - `PRIOK` → Priority
  - `QMNUM` → Notification Number
  - `TPLNR` → Functional Location
  - `EQUNR` → Equipment
  - `INGPR` → Planner Group
  - `IWERK` → Planning Plant
  - `VAPLZ` → Work Center
  - `TXT04` / `STATUS` → Status display
  - `OPERATIONS` → Operations tab data
  - `COMPONENTS` → Components tab data

3. Add a Work Order lookup input
- Add an order number input on the Work Orders screen so you can enter/search a work order number.
- Default it to `1000043` or `000001000043` so your sample works immediately.
- Before sending to SAP, automatically zero-pad the value to the SAP format.

4. Improve error handling
- If SAP returns `"Data is not available"`, show a clear message that the selected order was not found for the payload sent.
- If SAP returns an array like your sample response, display it in the Work Orders screen instead of falling back to demo data.

Technical details
- The issue is currently in `src/pages/WorkOrders.tsx`: it calls `callSapViaProxy(config)` without any body, so the SAP endpoint receives no `{ order: ... }` payload.
- `callSapViaProxy` only attaches a body for `POST`, `PUT`, or `PATCH`, so sending a payload with a GET config will not work unless the screen overrides the method for this lookup call.
- I will keep using the existing API Settings config and proxy; no backend/database changes are needed.