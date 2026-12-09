# Requisition Item beside Purchase Requisition (Services popup)

## What changes
In the Work Order External Processing / Services popup, the Purchase Requisition row gets a second locked box right after it, for the Requisition Item, using the same "/" separator as the Purchasing Group and FW Order rows. It fills from SAP on Change and Display and stays empty on Create. Nothing else changes, and nothing new is sent to SAP.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: in the Purchase Requisition `row(...)`, add `{sep}` plus a read-only, disabled `Input` (aria-label "Requisition Item", `w-16`, same styling) showing `pickByAliases(sapRow, ['BNFPO', 'PREQ_ITEM'])`.
- Add an assertion to the existing popup test that the Requisition Item box shows the SAP value and is read-only.
