# Hide Activity Type in Work Order Create > Operations

## What changes
- On the Work Order **Create** screen, the Operations table no longer shows the Activity Type (LARNT) column.
- Change and Display screens keep showing it.
- Nothing sent to SAP changes: LARNT stays in the OPERATIONS rows of the request exactly as before (blank unless the template supplies a value).

## Technical details
- `src/pages/CreateWorkOrder.tsx`: add a display-only list `visibleOperationColumns` = `operationColumns` minus any column whose key/aliases match LARNT when `!isEditMode`; use it only for the table header and row cells (around lines 1194 and 1202).
- `operationColumns` itself (used for Work calculation and other lookups) and all payload/template code stay unchanged.
- Verify in the browser: Create has no Activity Type column; Change still has it.
