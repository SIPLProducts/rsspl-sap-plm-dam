# Person responsible card: two columns of 5 fields

The Person responsible card on the Work Order Header Data tab now shows its 10 boxes side by side, 5 on the left and 5 on the right, on Create, Edit and Display.

- Left column: PlannerGrp, Planning Plant, Mn.wk.ctr, Work Center Plant, Person respons.
- Right column: Notifctn, Costs, Currency, PMActType, SystCond.
- On narrow phone screens the boxes still stack in one column.
- Only the look changes. Field values, buttons and what gets sent to SAP stay the same.

## Technical details
- `work-order-workspace.css` line 220 forces `grid-template-columns: 1fr` on every SAP box. Add a more specific rule scoped to the Person responsible box (`section[aria-label="Person responsible"]` inside `.work-order-sap-box.work-order-cols-2`) with `grid-template-columns: repeat(2, minmax(0,1fr))`. The existing slot order already alternates left/right, so 10 slots fill as 5 + 5.
- Keep the existing small-screen media query that drops back to one column.
