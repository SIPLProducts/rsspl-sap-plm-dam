# Remove the "Order" card from Order Confirmation

Remove the "Order" card shown in your screenshot from the Order Confirmation screen. The card holds Order Number, Operation, Confirmation Number and Status.

## What stays the same
- The order summary bar at the top, including "Change order".
- The Time confirmation table, Save, Cancel Confirmation and Actual Data.
- What is sent to SAP: the order values stay in the background, so payloads and checks are unchanged.

## Technical details
- `src/pages/OrderConfirmation.tsx`: delete only the JSX block with `sectionHead('Order')`, `renderGroup(groups.order)` and the Status cell (about lines 384-389). Leave the state, groups and helpers untouched.
