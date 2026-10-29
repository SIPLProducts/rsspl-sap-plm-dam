# Fix Work Order Save (Change) so it matches the Postman request

## What I found so far
- The Save button on Change Work Order uses the saved "Change Work Order" API: PUT `/dam/workorder/order?sap-client=300` — same address and method as your Postman call.
- The saved body template for that API has **every value as empty text** (`"nmbrper": ""`, `"arbei": ""`, `"req_quan": ""` ...). The app keeps each value's type from the template, so it sends text where Postman sends numbers:

```text
Field      Postman      App (likely)
nmbrper    2            "2" or ""
arbei      0            "" / 16
anzzl      2            ""
dauno      0            ""
rueck      0            ""
ofmnw      0            ""
req_quan   1            ""
bdter      "0000-00-00" ""
```
- Some operation/component values (anzzl, dauno, rueck, ofmnw, indet, steus, larnt) are read from the top level of the order data, but SAP returns them inside `OPERATIONS[0]` / `COMPONENTS[0]` with uppercase names, so they can come out empty.
- The exact error you see on Save is not confirmed yet, so step 1 confirms the cause before changing anything.

## Steps
1. **Confirm**: open order 210000000295 in Edit in the preview, capture the exact body the app sends and SAP's reply, and compare it field-by-field with your Postman body.
2. **Update the saved Change Work Order template** to your Postman body shape (numbers as numbers, `bdter` "0000-00-00"), without the order-specific values being fixed — they are still filled from the selected order and your edits.
3. **Fill operation/component values from the order's own SAP data** (`OPERATIONS[0]`, `COMPONENTS[0]`, case-insensitive), e.g. `anzzl`, `dauno`, `rueck`, `ofmnw`, `steus`, `larnt`, `indet`, `arbei` (from WORKHOURS), `req_quan` (from MENGE).
4. **Keep number fields as numbers** when the template value is a number, and convert screen values like `"2"` back to `2`; text fields (work centers, units) stay text.
5. Keep dates as `YYYYMMDD` (already done).
6. Add a test that builds the payload for order 210000000295 from a sample SAP reply and checks it equals your Postman body.
7. Re-check in the preview that Save shows "Order 210000000295 updated successfully" (only with your OK, since it changes the real order).

## Not changed
Create, Release, Technical/Business Completion, Cancel, Display, lookups, and every other API stay as they are.

## Technical details
- Files: `src/lib/sapWorkOrderChange.ts` (`buildChangeWorkOrderPayload`: read from operation/component rows, numeric coercion by template type), saved row "Change Work Order" in `sap_api_configs.body_template`, new `src/test/WorkOrderChangePayload.test.ts`.
- If step 1 shows a different cause (e.g. timeout, CSRF, card-level secret override), the fix targets that instead and the plan is updated.
