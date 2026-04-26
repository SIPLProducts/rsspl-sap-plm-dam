Root cause: the SAP request from API Settings is being sent as `GET` with no request body:

```text
method: GET
body: not sent
SAP response: "Data is not available"
```

Your Postman request works because it sends this payload:

```json
{ "order": "000001000043" }
```

For this SAP endpoint, the URL can stay the same, but the request must be sent as a payload-based lookup. The current API Settings test only attaches request bodies for `POST`, `PUT`, or `PATCH`, so a config saved as `GET` will never send `{ "order": ... }`.

Plan to fix:

1. Add a dedicated Work Order Detail API detector
   - Recognize configs named like `Get Work Orders`, `Work Order`, or endpoint `/analytics/workorder/order`.
   - Treat this endpoint as a payload-based SAP lookup.

2. Fix API Settings test request
   - Pre-fill the Request Body with:
     ```json
     { "order": "000001000043" }
     ```
   - Force the test request to send `POST` for this endpoint, even if the saved method is currently `GET`.
   - Keep the configured URL unchanged:
     ```text
     https://49.207.9.62:44325/analytics/workorder/order?sap-client=100
     ```

3. Fix Work Orders screen config matching
   - Let the Work Orders screen find the config whether it is saved as `GET` or `POST`.
   - Always send the payload as:
     ```json
     { "order": "000001000043" }
     ```
   - Continue zero-padding user-entered order numbers to SAP’s 12-digit format.

4. Improve response handling
   - Parse SAP’s array response and display:
     - `AUFNR` as Order Number
     - `TXT04` / `STATUS` as status
     - `TPLNR` as Functional Location
     - `IWERK`, `INGPR`, `VAPLZ`, `AUART` in the table/filter fields
     - `OPERATIONS` and `COMPONENTS` in the existing order detail data model
   - Show a clear message only when SAP really returns `"Data is not available"`.

5. Validation
   - Run a TypeScript/build check after changes.
   - Confirm the proxy request now shows:
     ```text
     method: POST
     body: { "order": "000001000043" }
     ```

Files to update:

- `src/pages/SapIntegration.tsx`
- `src/pages/WorkOrders.tsx`
- Possibly `src/lib/sapConfig.ts` only if a shared helper is needed for safe payload-based requests.