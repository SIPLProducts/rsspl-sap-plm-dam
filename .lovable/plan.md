# Work Orders list: Display and Change buttons on each row

## What changes
- Each row in the Work Orders list gets an eye button (Display) and a pencil button (Change) at the right end, the same look and position as the Notifications list.
- Eye opens that order on the Work Order Display screen. Pencil opens it on the Work Order Change screen.
- The pencil only shows for users allowed to change work orders, as on Notifications.
- Clicking a row still just selects it. The Release, Technical Completion, Business Completion, Cancel Business Completion and Cancel TECO buttons and their SAP calls stay exactly as they are.

## Technical details (`src/pages/WorkOrders.tsx` only)
- Add an empty, untitled header cell at the end of the table and widen the loading, error and empty message rows by one column.
- Row cell: ghost icon buttons (`h-7 w-7`, Eye/Pencil 3.5) with `stopPropagation`, navigating to `/work-orders/:orderNumber/display` and `/work-orders/:orderNumber`. Change is gated by `hasAccess('/work-orders/edit')`.
- No changes to SAP requests, list data or the existing action handlers.
