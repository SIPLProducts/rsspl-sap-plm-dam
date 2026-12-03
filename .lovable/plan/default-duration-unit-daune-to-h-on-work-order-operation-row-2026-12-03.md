# Default Duration Unit (DAUNE) to H on Work Order operation rows

## What changes
- In Work Order Create, Operations tab: the Duration Unit box shows **H** automatically, exactly like Work Unit, on the first row and on every row added with Add.
- Users can still type another unit; that value is sent to SAP unchanged.
- Change and Display keep showing the values SAP returns.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: the Add-row path (around line 635) sets only `ARBEH`; also set the duration unit to `DEFAULT_WORK_ORDER_OPERATION_UNIT`.
- The default currently only applies when the template row already has a `DAUNE` key; apply it to whichever duration-unit key the row uses (`DAUNE`, `DAUNORE` or `DURATION_NORMAL_UNIT`), falling back to `DAUNE`, so the screen box (which reads those aliases) is filled. No new SAP keys beyond the one the Operations mapping already sends.
- Extend `src/test/workOrderOperationUnits.test.ts`: a template row without DAUNE and an added row both get DAUNE = H.
