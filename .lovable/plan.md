The “Data is not available” response is happening because the Display Order Confirmation API is configured as GET, and the request being sent has no payload:

```json
{
  "method": "GET"
}
```

But your SAP API requires this request payload to fetch the order details:

```json
{
  "ORDER": "4000775"
}
```

So SAP is receiving a display request without the order number, and it returns `"Data is not available"`.

Plan to fix:

1. Correct the API Settings binding for Order Confirmation Display
   - Treat Display Order Confirmation as a write-style request that sends a JSON body.
   - Configure the test request body exactly as:
     ```json
     {
       "ORDER": "4000775"
     }
     ```
   - Ensure the saved field mapping is:
     - UI field: Order Number
     - SAP parameter: ORDER

2. Update the Order Confirmation Display call
   - When the user clicks Fetch Details, send this exact payload:
     ```json
     {
       "ORDER": "<entered order number>"
     }
     ```
   - Do not call the API without the `ORDER` field.
   - Support the existing API config named `Display Order Confirmation`, even if it was saved as GET, by forcing the runtime fetch-details call to send the payload correctly.

3. Display SAP response data on the Order Confirmation screen
   - Parse this response format:
     ```json
     [
       {
         "AUFNR": "4000775",
         "OPERATIONS": [],
         "COMPONENTS": []
       }
     ]
     ```
   - Show order header fields, operations, and components.
   - Auto-fill confirmation fields from the first operation:
     - `AUFNR` → `AUFNRD`
     - `ACTIVITY` → `VORNR`
     - `WORKHOURS` → `OFMNW_2`
     - `ARBEH` → `OFMNU`
     - `LTXA1` → confirmation text

4. Improve error message
   - If SAP returns `"Data is not available"`, show a clear message like:
     `No order details found. Please check the order number and Display Order Confirmation API method/payload.`

Technical details:
- Files to update:
  - `src/lib/sapOrderConfirmation.ts`
  - `src/pages/OrderConfirmation.tsx`
  - `src/pages/SapIntegration.tsx`
- No database schema change is needed.
- Existing API settings will remain usable; the app will normalize the display call so the `ORDER` payload is sent.