# Header Data: remove the "First operation" card

## What changes
- Remove the "First operation" card (Operation, Calc. key, Acty Type, WkCtr/Plnt, Ctrl key, Number, Work durtn, Oprtn dur., Person. no) from Header Data on Create, Edit and Display.
- The malfunction / damage / notification dates box stays where it is.

## What stays the same
- The same values are still edited in the Operations tab and sent to SAP unchanged.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts`: drop the `sap-first-operation` card definition.
- `CreateWorkOrder.tsx` / `work-order-workspace.css`: if the 50/50 row referenced this card, let the remaining dates box use the full row width.
