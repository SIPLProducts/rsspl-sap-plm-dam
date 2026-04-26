You are right: if this SAP endpoint works in Postman as **GET only**, then the app must mimic that exact request instead of forcing POST.

The problem is not the Work Orders table mapping. The issue is the request transport:

```text
Postman can send GET + raw JSON body.
Browser fetch cannot send GET + body directly.
So the app must send a POST to the proxy, and the proxy must forward a GET with raw JSON body to SAP.
```

The current proxy attempt timed out because the GET-with-body request was being forwarded with extra/unstable headers like `Content-Length` / CSRF behavior. We need to make it match Postman more closely.

Plan:

1. Update Work Order SAP lookup request format
   - Keep the SAP method as `GET`.
   - Send the request through the proxy as:
     ```json
     {
       "url": "https://49.207.9.62:44325/analytics/workorder/order?sap-client=100",
       "method": "GET",
       "headers": {
         "Content-Type": "application/json",
         "Accept": "application/json",
         "Authorization": "Basic ..."
       },
       "timeout": 30000,
       "body": "{\"order\":\"000001000043\"}"
     }
     ```
   - Do **not** add `X-CSRF-Token` for this GET lookup.
   - Do **not** manually add `Content-Length` from the frontend.

2. Update API Settings test for `Get Work Orders`
   - When testing this API, force the SAP method to `GET`.
   - Keep the visible request body as:
     ```json
     { "order": "000001000043" }
     ```
   - Internally serialize it as raw JSON string before sending to proxy, like Postman raw JSON.

3. Update Work Orders screen
   - When clicking/loading Work Orders, call the same GET/raw-body helper.
   - Parse your SAP response array:
     - `AUFNR` → Order Number
     - `AUART` → Type
     - `TXT04` / `STATUS` → Status
     - `TPLNR` → Functional Location
     - `IWERK` → Plant
     - `VAPLZ` → Work Center
     - `OPERATIONS` and `COMPONENTS` → detail data

4. Remove incorrect fallbacks
   - Remove POST retry attempts for this specific Get Work Orders endpoint, because you confirmed SAP expects GET only.
   - Remove GET query-param fallback, because SAP returned `Data is not available` with query param.

5. Add clear error message if proxy still returns 408
   - If the app sends the exact Postman-style GET body but the proxy still times out, the remaining fix must be in the Render proxy server: it must forward GET bodies using a Node `http/https.request` style implementation, not browser-style `fetch` behavior.

Validation:

- Run TypeScript check.
- Verify the browser network request to proxy contains:
  ```text
  method: GET
  body: "{\"order\":\"000001000043\"}"
  ```
- Confirm no `X-CSRF-Token` and no frontend-added `Content-Length` are included for this Work Order GET lookup.