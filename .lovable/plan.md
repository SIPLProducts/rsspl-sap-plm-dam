# Make all Work Order boxes and tables editable on Create too

## Root cause
On the Create screen, boxes that have no matching key in your API settings (e.g. Costs > Estimated costs, Currency, and similar boxes on other tabs) are drawn as locked grey boxes, and the Costs/Partner/Objects tables have no Add button or editable cells. The "editable on screen" behaviour added earlier was switched on only for the Edit screen.

## What changes
- Create screen: every SAP box without an API key becomes a normal editable box (same input type as on Edit: text, date, time, number or checkbox).
- Create screen: Cost overview, Key figures, Partner and Object List tables get Add / Remove and editable cells, same as Edit.
- Equipment Enter lookup keeps working on these boxes.

## Unchanged
- What is sent to SAP on Save: these screen-only values are not added to the request (same rule as Edit).
- Fields that already map to your API settings, Edit screen, Operations/Components, layout and tabs.

## Technical details
- `CreateWorkOrder.tsx` `renderSapSection`: drop the `isEditMode` condition so `WorkOrderDraftInput` is always rendered (remove the readOnly placeholder branch).
- `renderSapTable`: drop `isEditMode` gates on the Add button, cell inputs, remove column and colSpan.
- Update `WorkOrderPresentation.test.tsx` to assert these boxes/tables are editable on Create and the POST body is unchanged; run full suite and a browser check of Costs/Partner/Objects on Create.
