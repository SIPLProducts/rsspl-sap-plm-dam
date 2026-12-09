# Fix Priority dropdown on Change Work Order

## What you will see
- On Change Work Order, Priority becomes the same dropdown as on Create: 1 - Very High, 2 - High, 3 - Medium, 4 - Low.
- The priority SAP already has for the order stays selected. If SAP has a value outside 1-4, it still shows as an extra option, so nothing is lost.
- Display stays locked. What goes to SAP is the same field and value as before.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: remove `'PRIOK'` from the edit-mode list that renders `WorkOrderDraftInput` (plain text box), so the existing PRIOK `Select` renders in Change too.
- In that Select, add the current value as an option when it is not 1-4, and use the `instance || field.path` id like the Order Type select.
- No change to `updateForm('Priority')`, mappings or payload builders.
