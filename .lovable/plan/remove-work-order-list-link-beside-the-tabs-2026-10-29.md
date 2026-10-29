# Remove "Work order list" link beside the tabs

- On every Work Order screen, remove the "Work order list" link that sits to the right of the Create | Edit | Display tabs.
- The tab bar then matches the Notification screen: just the three tabs.
- Nothing else changes. The sidebar "Work Orders" link and all buttons, saving and SAP actions work as before.

## Technical details
- `src/components/shared/WorkOrderModeTabs.tsx`: delete the `mode !== 'list'` link button and the unused `List` icon import.
