# Work Orders: Create / Edit / Display only (no list)

## What changes

1. **Work Orders opens straight to Create**
   - Clicking "Work Orders" in the sidebar opens the Create tab. The order list page is no longer shown.
   - The "Work order list" link next to the tabs is removed.
   - Saving or cancelling on Create, Edit or Display returns you to the Create tab, not the list. Order Confirmation's Cancel button does the same.
   - Release, Technical Completion, Business Completion and Cancel Business Completion are still on the Edit screen, so no actions are lost.

2. **Edit and Display entry screens, SAP style** (matching the Notification screen)
   - A titled panel ("Change Work Order: Initial Screen" / "Display Work Order: Initial Screen") with an Order field and a search (F4) button inside it.
   - F4 opens a search popup that shows orders from the existing Work Order list API, with a search box. Picking a row fills the Order field.
   - Enter, or the Continue button, opens the order. Edit loads the full editable screen. Display loads the same screen with every field locked.
   - If the number isn't found, the existing load message from SAP appears on the order screen, as it does today.

3. **One consistent look across all three tabs**
   - The same tab bar, header strip, cards and spacing on Create, Edit and Display.

## Unchanged
Saving, payloads, lookups, the order detail fetch, the Release/TECO/Business actions, and every API setting. The old list page's code is kept, so the current list tests keep running.

## Technical details
- `App.tsx`: `/work-orders` renders `CreateWorkOrder` (create mode) instead of `WorkOrders`. `CreateWorkOrder` treats a missing `orderNumber` as create, so no logic changes there.
- `WorkOrderModeTabs`: drop the list mode and the list link. `workOrderModePath('list')` goes away.
- Change the `navigate('/work-orders')` calls after save/cancel/close in `CreateWorkOrder.tsx` and `OrderConfirmation.tsx` to `/work-orders/create`. The Dashboard "View All" links can keep `/work-orders`, which now opens Create.
- `WorkOrderNumberEntry.tsx`: SAP-style initial screen plus an F4 dialog. The dialog reuses the list fetch that `WorkOrders.tsx` already uses (the same service and config). It is read-only GET only, cached for as long as the dialog is open.
