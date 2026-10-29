# Operations tab — remove columns, make all editable

## What changes
- Remove the **StTextK** column and the last three columns (**VSTTXT**, **RUECK**, **OFMNW**) from the Operations table on Create and Edit Work Order.
- Every remaining column becomes a typeable box. The greyed-out columns (SOp, Actual work, the duration Un, and C.Key) become editable too.

## What stays the same
- Layout, column order, sub-tab buttons, Add/remove, Save, Work Center lookup.
- What is sent to SAP: VSTTXT, RUECK and OFMNW keep their values from the API settings, they're just hidden. The columns that were greyed out have no matching field in the Create Work Order API, so whatever is typed there is kept on screen but not sent to SAP, the same way other screen-only boxes work today.

## Technical details
- `workOrderOperationColumns.ts`: drop the StTextK entry; add a hidden-keys list (`KTSCH`, `VSTTXT`, `RUECK`, `OFMNW`) filtered out of the appended extras.
- `CreateWorkOrder.tsx`: unmapped columns render `WorkOrderDraftInput` bound to `uiFields["operations.{idx}.{label}"]` instead of a disabled input (presentation-only draft, excluded from payload).
- Update the column test: StTextK and the three keys are absent; an unmapped column has no field.
