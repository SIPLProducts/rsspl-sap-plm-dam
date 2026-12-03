# Remove the Partner tab from Work Order screens

## What changes
- The **Partner** tab disappears from the Work Order tab bar (Create, Change and Display share the same tab bar).
- All other tabs (General Information, Operations, Components, Costs, Objects, Additional Data, Location, Planning, Control) stay in the same order and work as before.
- Nothing sent to or read from SAP changes; partner data, if SAP returns any, is simply not shown.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: filter `partner` out when rendering `workOrderTabs` (render-only). If the active tab were ever `partner`, fall back to `header`.
- Keep the Partner definitions in `workOrderPresentation.ts` untouched so mappings stay intact.
