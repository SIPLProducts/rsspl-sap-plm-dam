# Work Order screen: match the SAP reference layout

Goal: Create / Edit / Display Work Order look like screenshot 1, with no inner scroll box inside the card. The page scrolls normally if needed; nothing is squeezed into a scrolling card.

## What changes on screen

1. **Remove the inner scroll** added last round (the fixed-height tab area). Tab content grows naturally.
2. **Header like the reference**
   - Left: small "Maintenance Order" title, big order number + description, then a facts row (Order Type, Priority, System Status, User Status) with label above value.
   - Right: Save / Release / Technically Complete / Close / Print buttons as small outlined buttons in one row (only those that already exist for the mode; Release etc. only in Edit/Display).
   - Equipment and Functional Location shown at the top right when the order has them.
   - Order Type / Order Number / Description boxes move into the "Order Details" card instead of a separate row.
3. **Tabs**: thin single-line tab strip with counts, no horizontal scroll bar (tabs wrap if they do not fit).
4. **General Data tab = 4-column card grid** like the reference: Order Details, Reference Object, Planning Dates, Additional Data. Compact label-left / box-right rows with the existing F4 search icons inside the box.
5. **Long Text** card under the grid.
6. **Operations and Components** tables shown as compact sections (small header row, checkbox column, tight rows), same columns and editing as today.
7. **Smaller everything**: 12px text, 28px boxes, tight card padding, so the whole first view fits on a laptop screen like the reference.
8. Panels SAP does not send (Costs card, Status Timeline, Attachments, Related Objects, picture) are not added, to avoid fake data. Key Information / Related Objects show only fields that already exist in the order data, if any.

## Not changed
Fields sent to SAP, Save/Release/Complete/Cancel logic, F4 lookups, API settings, Notification screens.

## Technical details
- `src/styles/work-order-workspace.css`: drop the `max-height: calc(100vh - 21.5rem)` / overflow on tabpanels and the one-page `overflow:hidden`; make the tab list `flex-wrap` with no overflow-x; add 4-column grid (`repeat(4, minmax(0,1fr))`, 2 cols under 1280px, 1 col on mobile).
- `src/pages/CreateWorkOrder.tsx`: restructure header (facts `<dl>`, right-aligned button group, equipment/FL block), move Order Type/Number/Description into the Order Details card, group existing header sections into the four reference cards (presentation only, same field keys and handlers).
- Verify with Playwright at 1280x800 and the user's 889x529 viewport on Create and Edit (order 210000000295); run Work Order tests.
