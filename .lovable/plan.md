# Fix "SAP returned no data for Work Order 210000000295" on Edit/Display

## What I found so far
- The app's Edit/Display screen uses the saved "Work Order Ftech" GET API (`/dam/workorder/order?sap-client=300`) and sends `{"order":"210000000295"}` as the body — the same as Postman.
- The message appears only when SAP's reply reaches the app but contains no order row (e.g. an empty list `[]`, or a status/error object instead of the order).
- The exact reason SAP sent an empty reply to the app is **not confirmed yet**. Likely candidates:
  1. The middleware running on your PC is an older copy that drops the body on GET requests, so SAP receives no order number and returns nothing.
  2. Postman carries a SAP session cookie (Cookies 2) that the app doesn't have.
  3. SAP wraps the reply in an object the app doesn't unwrap.
- The app also adds an extra `X-CSRF-Token: Fetch` header on this GET, which Postman doesn't send.

## Steps
1. **Confirm the cause**: add a "show SAP reply" detail to the error so the screen shows SAP's actual answer (status + first part of the body) instead of only "no data". Compare with the middleware window's `SAP REQUEST PAYLOAD` / `SAP RESPONSE` lines for the same order.
2. **Fix based on what SAP actually returned**:
   - If the body is missing at SAP: make sure the shipped middleware always forwards the GET body with `Content-Type: application/json`, and give you an updated middleware download to replace the running copy.
   - If the reply is wrapped (e.g. `{ "DATA": [...] }` or `{ "ORDER": {...} }`): unwrap that shape when reading the order.
   - Stop sending `X-CSRF-Token: Fetch` on this read-only lookup so the request matches Postman.
3. Add a small test that the lookup reads order 210000000295 from the exact Postman reply shape (top-level list with `AUFNR`, `AUART`, `KTEXT`, …).
4. Check in the preview by loading 210000000295 on Edit and Display.

## Not changed
Save, Release, Technical/Business Completion, Create and all other Work Order APIs and payloads stay as they are.
