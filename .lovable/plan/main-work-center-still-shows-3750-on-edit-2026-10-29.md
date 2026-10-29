# Main Work Center still shows 3750 on Edit

## What we know
- Your screenshot comes from the live site (rsspldam.siplproducts.com). Today's fix is only in the preview until you publish, so the live site can't show it yet.
- The Edit screen fills its boxes from the **Work Order detail** API, not from the order list. The list returns `GEWRK: "3750EL"`. I haven't yet seen what the detail API returns for this field. It may send `3750`, use a different field name, or leave it out.

## Steps
1. **Check the real reply.** Open order 210000000280 in the preview, with the middleware running. Record what the detail API returns for `GEWRK`, `VAPLZ` and `MWRK_CENT`, and what the screen shows.
2. **Fix based on that reply:**
   - If the detail reply has the correct value under another name, add that name to the Main Work Center mapping.
   - If the detail reply has no work center, or a value that differs from the list row, fill the box from that order's row in the SAP order list (which has `3750EL`). Only that order's row is used, never a fixed value.
   - The app keeps using the saved sample `3750` only when SAP returns nothing.
3. Add a test with the real reply shape, run the Work Order tests, and check the box in the preview.

## Not changed
API settings, request bodies, Save and status actions, and other fields.

## Technical details
- Logic lives in `src/pages/CreateWorkOrder.tsx` (Edit hydration around line 390, `headerBindings.GEWRK`), and in `src/lib/sapWorkOrderLookup.ts` / `sapWorkOrders.ts` (`WorkCenter` aliases).
- If the list row is the fallback, reuse the existing order-list fetch, filtered to the selected AUFNR. Ignore an outdated reply if it arrives after you have moved to another order.
