# Work Order: match reference screen layout (look only)

Fields, buttons, data and what goes to SAP stay the same for Create, Edit and Display.

## What changes
1. **Create / Edit / Display buttons:** these become small 24px pills, matching the size of Save and Cancel. They move out of the big box at the top and into the right end of the title bar, next to Save and Cancel. The screen name "Create Maintenance Order", the order number and the description stay on the left.
2. **Title bar:** "New" or the order number and the description sit on one line. Main Work Center and the other facts sit in one row under it. The bar is about half its current height.
3. **Order Type / Order Number / Description row:** this row moves into the title bar so it doesn't take up a separate band.
4. **HeaderData on one screen:**
   - Cards sit side by side in 4 columns: Person responsible, Dates, Reference object and Malfunction data. Malfunction data moves up beside the others instead of using the full width below.
   - Inside the larger Person responsible card, fields sit in two pairs per row (label + box, label + box), like "Order Type | Priority" in the reference.
   - Labels are 11px, boxes are 22px tall, and rows have 3px between them. Long labels stay on one line and are cut off with "…", with the full name shown on hover.
5. **Other tabs (Operations, Components, Additional Data, Location, Control and so on):** the same density applies. Tables are full width with 22px rows and no inner scrollbars. Wide tables scroll sideways only on a narrow screen.
6. **Page:** less outer padding and a light grey background with white cards. At about 1280x720, HeaderData fits without the page scrolling.

Panels in the reference that SAP has no data for (Key Information costs, Status Timeline, Attachments, Order Progress) are not added.

## Technical details
- `CreateWorkOrder.tsx`: move `<WorkOrderModeTabs>` into the right-hand actions group of `.work-order-page-heading`, and move `.work-order-central-header` inside the heading block. Only markup positions change, and no handlers change.
- Mode tabs component: add a `compact` class variant (24px pills).
- HeaderData: give the Malfunction/Damage/Notif. dates sub-tab block a class so it becomes a fourth grid column. Make the Person responsible section grid `grid-template-columns: repeat(2, …)`.
- Add a final override block in `src/styles/work-order-workspace.css` that uses tokens only.
- Verify Create, Edit and Display with Playwright at 1280x720 and 889x529, and run the Work Order tests.
