# Freeze the Notification Actions table header

## Change
- Same approach as Work Order Actions: the Notification list rows scroll inside a box about two-thirds of the screen tall, and the column header row stays pinned at the top.
- Sideways scrolling for wide tables still works. Columns, filters, selection, actions and SAP data stay the same.

## Technical details
- `src/pages/Notifications.tsx` only: change the table's `CardContent` from `p-0 overflow-x-auto` to `p-0 [&>div]:max-h-[65vh] [&>div]:min-h-[320px]` (the shared Table wrapper becomes the scroll area), and give `TableHeader` `sticky top-0 z-10 bg-card [&_th]:bg-card` plus an inset bottom border shadow. The shared Table component is not changed.
