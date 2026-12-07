# Remove the Notification charts

## Change
- Remove the three chart cards (By Status, By Priority, By Type) from the Notification screen.
- The count cards above, the filters, the table, selection and all actions stay as they are.

## Technical details
- `src/pages/Notifications.tsx`: delete the `{/* Charts - react to filters */}` grid block, plus any chart-only data/imports that become unused. No change to data loading or SAP calls.
