# Work Order screen redesign (look and feel only)

## What changes

1. **Work Orders opening screen**
   - The same page as now: search by SAP number, search box, filters, the selected-order action bar (Release, Technical Completion, Business Completion, Cancel Business Completion) and the order table.
   - Removed: the count cards (Total, Released, Created...) and the three charts (By Status, By Priority, By Order Type).
   - Tidier spacing, a compact header and a clean table with sticky headers.

2. **Three main tabs: Create | Edit | Display**
   - A single tab bar at the top of the Work Order screens, styled like the Notification tabs.
   - Create opens the current Create Work Order form.
   - Edit and Display ask for a work order number (or come from the list) and open that order. Edit uses the current edit form. Display shows the same layout with every field locked.
   - Clicking a row in the list still opens Edit, as it does now. A new eye button on each row opens Display.

3. **Create/Edit/Display layout, following the reference image**
   - Header strip: order number + description, Order Type, Priority, System/User Status, Equipment and Functional Location on the right. Action buttons (Save, Release, Technically Complete, etc.) sit top right.
   - Section tabs below it (General Data, Operations, Components, Additional, Location, Control...), using only the tabs we have today.
   - General Data appears as side-by-side cards: Order Details | Reference Object | Planning Dates | Additional Data. Long Text gets a full-width card underneath.
   - The **Operations** and **Components** tables come next, each in its own card with a title, a row count and Add/Delete buttons on the right. They use compact rows with checkboxes, like the reference.
   - Consistent field heights, labels and alignment, with search (F4) icons inside the inputs.

## Not included (no data for these today)
Order Progress bar, Key Information costs, Status Timeline, Related Objects, Attachments, equipment photo, and the Services/PR/PO/Confirmations/Costs/Permits/Documents/History tabs. They need SAP data we don't fetch yet, so I won't add them with made-up numbers.

## Unchanged
All SAP calls, payloads, saving, validation, lookups, Release/TECO/Business Completion actions, filters and list loading.

## Technical details
- `WorkOrders.tsx`: delete the summary-card and recharts blocks, plus their now-unused imports. Keep the computed status data only where it's still used.
- Add `WorkOrderModeTabs` (modelled on `NotificationModeTabs`) and a number-entry screen for Edit/Display. Add a route `/work-orders/:orderNumber/display` that renders `CreateWorkOrder` with a `readOnly` flag. That flag disables inputs and hides write buttons, just as the Notification Display does.
- `CreateWorkOrder.tsx`: restructure only the JSX/CSS (header strip, four-column General Data grid, carded tables). Bindings and handlers stay as they are.
