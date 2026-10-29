# Work Orders: Edit and Display only

## What changes

1. **Only two tabs: Edit | Display**
   - The Create tab and the "Work order list" link are removed from the tab bar.
   - Clicking "Work Orders" in the sidebar opens the Edit tab's initial screen. The order list page is no longer shown.
   - The Create Work Order screen stays in the code but nothing in Work Orders links to it any more. Saving that screen is unchanged.

2. **Edit and Display initial screens, SAP style** (like the Notification screens)
   - A titled panel ("Change Work Order: Initial Screen" / "Display Work Order: Initial Screen") with an Order field and a search (F4) button inside it.
   - F4 opens a search popup that lists orders from the existing Work Order list API, with a search box. Picking a row fills the Order field.
   - Enter, or Continue, opens the order. Edit loads the full editable screen with Save, Release, Technical Completion, Business Completion and Cancel Business Completion. Display loads the same screen with every field locked and no write buttons.

3. **Navigation**
   - Cancel/Close and the return after saving go back to the Edit initial screen instead of the list. Order Confirmation's Cancel does the same.

4. **Consistent look**
   - The same tab bar, header strip, cards and spacing on Edit and Display.

## Unchanged
Saving, payloads, lookups, the order detail fetch, the Release/TECO/Business actions, and all API settings. The old list page's code is kept, so its existing tests still run.

## Technical details
- `App.tsx`: `/work-orders` renders `WorkOrderNumberEntry mode="edit"`.
- `WorkOrderModeTabs`: only the `edit` and `display` modes; remove the list link.
- `CreateWorkOrder.tsx` and `OrderConfirmation.tsx`: change their `navigate('/work-orders')` calls to `/work-orders/edit`, and have the Display tab follow the current order number.
- `WorkOrderNumberEntry.tsx`: SAP-style panel plus an F4 dialog. The dialog reuses the list GET service and config that `WorkOrders.tsx` already uses (read-only), and fetches once each time it opens.
