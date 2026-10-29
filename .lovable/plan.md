# Fix the "SAP request timed out" error on Create Work Order

## Postman vs app
Postman sends to the same address and gets an answer in 0.6 seconds ("Order was saved with number 210000000276"). The app's request waits the full 30 seconds. There are two differences:
- The app first asks SAP for a security token (CSRF) and then sends the order in that same SAP session. Postman sends the order directly.
- The app's request body differs from Postman's. For example, the app sends `GEWRK` as the number `3750` where Postman probably sends text.

Note: your Postman test already created order 210000000276.

## Step 1 — find the exact difference (no SAP write)
Compare the app's request body with the Postman body field by field, plus the request headers (token, cookie and content type). Fix whatever differs: field types, and the token step if SAP hangs on the session-based request. Field names, values and the shape of the request stay unchanged.

## What the new error means
The previous block (403) is gone. The request now gets through the middleware to your SAP server (`10.150.1.21:8103`). But SAP didn't answer within the 30-second limit, so the middleware stopped waiting and returned 504. SAP may still have finished the work after that, so **an order may already have been created**. Check in SAP (IW33/IW39, description "Maintenance Test") before you send the request again.

The Test API panel also still shows the old sample address `sap-server:8000`. That is only the label: the request itself uses your SAP System's address, which is why it reached SAP.

## Fix
1. **Show the real address** in the Test API panel, i.e. the address the request actually goes to (`http://10.150.1.21:8103/dam/workorder/order?sap-client=300`).
2. **Give Create Work Order more time:** if the card is still on the default 30 seconds, it waits up to 120 seconds. Other APIs keep their settings. A timeout you set yourself in the card's Settings tab still wins.
3. **Stop automatic resending on the Create Work Order screen.** Today, if SAP is slow (timeout or 502/503/504), Save quietly resends the same order up to 3 times, which can create duplicate orders. Instead it will send once and, on a timeout, say: "SAP did not answer in time. The order may have been created — check SAP before saving again." This matches the rule already used for Notification Create.
4. **Explain timeouts clearly in the test panel:** "SAP received the request but did not reply in time…" instead of the raw error.

## Check
- Tests: the Create Work Order timeout is 120 seconds when the card uses the default, a slow reply is never resent, and the displayed address uses the SAP System host.
- I won't send a real Create request to SAP myself.

## If it still times out after 120 seconds
The delay is inside SAP (the `/dam/workorder/order` service). Your SAP/ABAP team should check that service, for example in SM21/ST22, because a lock, a missing required field or a dump can keep it from answering.
