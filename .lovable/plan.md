# Auto-calculate Work in Work Order Operations

## What changes
On the Work Order Create and Change screens, in the Operations tab, the **Work (ARBEI)** box fills in automatically as **No. of Capacities (ANZMA) × Duration (DAUNO)** whenever either of those two values is changed (e.g. 2 × 8 = 16).

- Recalculates per operation row, every time Capacities or Duration is edited.
- If either value is blank or not a number, Work is left as it is.
- Work stays editable; a manual value holds until Capacities or Duration is changed again.
- The result is rounded to 3 decimal places, with no trailing zeros (2 × 1.5 = 3).
- The Display screen is unchanged (read-only).
- What gets sent to SAP is unchanged: the calculated Work goes into the same Work field the box already sends. Nothing else is added or removed.

## Technical details
- New pure helper `calculateOperationWork(capacities, duration)` in `src/components/work-orders/workOrderOperationWork.ts`, returning the product or `null`.
- In `CreateWorkOrder.tsx`, the operations cell `onChange`: when the edited column's aliases include ANZMA/ANZZL or DAUNO, read the other value from the same row, compute the product, and write it to the Work column through that column's existing path (`updateOperation` when bound, otherwise `updateConfiguredValue('operations', <work field key>, …, idx)`). This means the existing payload overlay and the Change alias translation (`rowEdits`) carry the value.
- Unit test `src/test/workOrderOperationWork.test.ts`: 2×8=16, 1.5×2=3, blank or non-numeric gives null.
