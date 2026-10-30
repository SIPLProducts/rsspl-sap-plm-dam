## Smaller Create / Edit / Display buttons on the Work Orders list

On the first Work Orders screen, shrink the Create, Edit and Display buttons to the small size used in the Create Work Order header (the screenshot). They get a small height, small text, small icons and tight spacing.

Refresh gets the same small size so the whole row matches. Colors and what each button does stay the same.

### Technical
- In `src/pages/WorkOrders.tsx`, render `<WorkOrderModeTabs mode="list" compact />`.
- Give the Refresh button `size="sm"` with the same height and text size as the compact tabs.
- `WorkOrderModeTabs` stays as it is. If the compact size measures smaller than the screenshot (about 28px tall, 13px text), raise the compact height and text there so the list page and the Create screen match.
