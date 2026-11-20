# Replace the browser "site says" popup on Cancel Confirmation

## What changes
- Clicking **Cancel Confirmation** will no longer show the browser's own popup (the one headed "rsspldam.siplproducts.com says").
- Instead, an in-app confirmation box styled like the rest of the app shows "Cancel N confirmation(s) for order X?" with **Yes, cancel** and **No** buttons.
- Nothing else changes: the same lines are sent to SAP, with the same messages and refresh afterwards.

## Technical details
- `src/pages/OrderConfirmation.tsx`: remove `window.confirm`; add `cancelDialogOpen` state and a shadcn `AlertDialog`. The button opens the dialog after validation; the dialog's confirm action runs the existing send logic.
