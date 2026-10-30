## Move Create / Edit / Display into the Work Orders header

On the Work Orders list page, take the Create / Edit / Display switch out of its own box above the title. Put it in the top-right action group, to the left of Refresh and Create Work Order, all on one line.

- Use the same height as the Refresh button so the row lines up neatly.
- On narrow screens the whole group wraps together under the title.
- Clicking Create, Edit or Display still goes to the same screens as today.

### Technical
In `src/pages/WorkOrders.tsx`, remove the `<WorkOrderModeTabs mode="list" />` line above `PageHeader` and render it as the first child inside `PageHeader`, before the Refresh button. Don't change anything else.
