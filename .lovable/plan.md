## Move Create / Edit / Display into the Work Orders header

On the Work Orders list page, take the Create / Edit / Display switch out of its own box above the title. Put it in the top-right action group, next to Refresh, all on one line.

- Remove the green "Create Work Order" button, since the Create tab already does the same thing.
- Use the same height as the Refresh button so the row lines up neatly.
- On narrow screens the group wraps under the title.
- Create, Edit and Display still go to the same screens as today.

### Technical
In `src/pages/WorkOrders.tsx`, remove the `<WorkOrderModeTabs mode="list" />` line above `PageHeader` and render it inside `PageHeader` before the Refresh button. Delete the role-guarded Create Work Order `Button` block. Leave all other logic unchanged.
