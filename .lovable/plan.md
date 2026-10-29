# Restore Work Order fields from before 12:30 pm

Only two sets of fields were added after 12:30 pm today, both by the redesign. Every tab (Header Data, Operations, Components, Additional, Location, Control and the rest) still has the same fields it had at 12:30 pm.

## Remove
- **Order summary strip** at the top of Edit/Display: Order, Description, Order Type, Priority, System Status, Equipment, Functional Location. Those values already appear in their own fields below.
- **View column** (eye button) on the Work Order list.

## Keep as is
- All the original fields, their names and positions.
- The Create/Edit/Display tabs, the card styling and the charts staying removed, as you asked earlier today. If you also want those undone, the History tab can restore the 12:30 pm version exactly.
- Saving, SAP actions, lookups and API calls.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: delete the `work-order-summary` `<dl>` block.
- `src/pages/WorkOrders.tsx`: delete the View header/cell, set `colSpan` back to `displayFields.length + 1`, and drop the `Eye` import.
- Leave the unused `.work-order-summary` CSS out of `work-order-workspace.css`.
