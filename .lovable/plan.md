# Rename "Actual Work" to "Work" in Work Order Operations

Only the column heading text changes on the Work Order Operations table (Create, Change, Display).

- `src/components/work-orders/workOrderOperationColumns.ts`: label `Actual Work (ARBEI)` becomes `Work (ARBEI)`, tooltip `Actual work` becomes `Work`. Field key (WORKHOURS) and aliases (ARBEI, WORK_ACTIVITY) stay exactly as they are, so nothing changes in what is sent to or read from SAP.
- `src/test/workOrderOperationColumns.test.ts`: update the label lookup to `Work (ARBEI)`, still expecting key WORKHOURS.

Order Confirmation labels are left alone.
