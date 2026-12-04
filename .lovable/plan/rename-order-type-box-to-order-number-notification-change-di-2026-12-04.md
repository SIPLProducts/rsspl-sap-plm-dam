# Rename "Order Type" box to "Order Number" (Notification Change/Display)

## What changes
- In the Technical Object card, the box labelled **Order Type** becomes **Order Number**.
- It keeps showing SAP's `orderid` value, which is the order number (e.g. 260000000005), so the value, the eye button and its jump to Work Order Display stay as they are.

Nothing else changes.

## Technical details
- `src/pages/CreateNotification.tsx`: change the label text to "Order Number" and rename the input id/aria wording to match; keep the `orderid` binding.
- `src/lib/notificationOrderType.ts`: update the comment only (function and test unchanged).
