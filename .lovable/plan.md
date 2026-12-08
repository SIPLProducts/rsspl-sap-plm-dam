# Remove sample values from the Work Order External Processing popup

## What changes
In the External Processing popup (opened from an operation on Work Order Create/Change/Display), boxes like Operation Qty (10 / H), Price (100) and Per (1) are currently filled from the sample values saved in the API settings, not from SAP. After this change:
- **Create**: the popup opens with empty boxes (Operation Qty stays locked and empty, since there's no SAP reply yet). Whatever you type is kept as before.
- **Change / Display**: boxes show only what SAP returned for that operation in the order details. Your own edits in the popup still go on top.
- Services rows also come only from the SAP reply or from your own entries, never from sample rows.

## Not changed
What gets saved to SAP, the request/reply formats, the saved API settings, service lookup, total price calculation and the rest of the Work Order screen stay the same.

## Technical details
- `src/pages/CreateWorkOrder.tsx` (popup render ~line 1245): pass a live-only row to `OperationExternalDialog`: the `OPERATIONS` entry from `liveDetails` matching the operation number (fallback: same index), or `{}` when there's no live reply. Use it for `sapRow`, `quantity` and `unit`. `configuredRows('operations')` (template samples) is no longer the source for the popup. Save builders stay as they are.
- Check that `parseServices` in `OperationExternalDialog.tsx` doesn't fall back to template rows. If it reads services from `sapRow`, the live-only row already covers that.
- Tests: add a case where the popup gets an empty live row (Create) and Price/Per/Operation Qty are blank, and keep the existing live-value test.
- Check in the browser: open Create → Operation → External Processing and confirm the boxes are empty.
