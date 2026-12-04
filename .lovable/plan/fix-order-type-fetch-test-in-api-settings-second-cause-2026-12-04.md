# Fix Order Type Fetch test in API Settings (second cause)

## Why it still fails
My first fix covered the wrong rule. The real culprit is the **name** "Order Type Fetch": API Settings matches any name like "Order ... Fetch" as the Order Confirmation details API. It then replaces your body `{ "WORD_TYPE": "ZM06" }` with `{ "ORDER": "4000775" }` (a built-in sample). SAP gets no WORD_TYPE and returns an empty body, which is why you also see the extra `orderDetails` line in the response.

Also note: your screenshot is from rsspldam.siplproducts.com (your own server). Changes only appear there after you redeploy the latest code to it.

## Fix
- Only rewrite the body for Order Confirmation details when the body actually contains an order number (`ORDER` / `AUFNRD` / `AUFNR`), and only for POST/PUT/PATCH as its send rule already requires.
- Any other body (like `WORD_TYPE`) is sent to SAP exactly as typed, like Postman, and the SAP reply is shown unchanged.
- Order Confirmation, Work Order lookup and all other APIs keep working as today.

## Checks
- Small test: "Order Type Fetch" GET with `WORD_TYPE` keeps its body; an Order Confirmation fetch with `ORDER` still gets the normal treatment.
- Build check; I'll also run the Send Request flow in the preview to see the outgoing body.

## Technical details
- `src/pages/SapIntegration.tsx`: guard the `isOrderConfirmationDisplayConfig` normalize branch with method in POST/PUT/PATCH and a new `hasOrderConfirmationFetchKey(body)` helper in `src/lib/sapOrderConfirmation.ts`; check where `orderDetails` is added to the shown response and apply the same guard.
