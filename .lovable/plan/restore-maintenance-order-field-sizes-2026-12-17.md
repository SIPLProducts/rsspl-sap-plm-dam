# Restore Maintenance Order field sizes

## Scope
Restore Create Maintenance Order to its layout immediately before the recent label-based sizing change. This includes Description, Duration, the remaining header and tab fields, and table columns. Keep the earlier Order Confirmation OP Text adjustment and all unrelated changes untouched.

## Changes
- Remove the label-based sizing applied to Create Maintenance Order.
- Restore the original field widths, header grid, table sizing, alignment, spacing, and small-screen layout by removing only the recent sizing overrides.
- Preserve existing field values, required indicators, validation, calculations, lookup buttons, tabs, scrolling, Save and Cancel behavior, and SAP requests. Do not roll back the whole project.

## Technical details
- Remove the `useWorkOrderLabelWidths` import, invocation, and root reference from `CreateWorkOrder.tsx`.
- Delete the sizing-only hook after confirming it has no other callers.
- Remove the appended Create-only label-sizing block from `work-order-workspace.css`, retaining the original stylesheet rules.
- Use the changes in commit `e7897c7c` as the precise rollback boundary, rather than replacing entire files or restoring a repository-wide version.

## Verification
- Compare the affected presentation code with the pre-sizing version to confirm an exact, scoped restoration.
- Run the relevant existing Work Order tests and distinguish any pre-existing failures from regressions.
- Check Description, general-information fields, Operations, and Components at desktop, the current 889px width, and mobile; verify alignment and table scrolling.
- Exercise field entry, lookup controls, and a controlled simulated Save/readback without writing to live SAP, confirming no changes to outgoing field values or request structure.
- Confirm the preview has no new build or runtime errors.
