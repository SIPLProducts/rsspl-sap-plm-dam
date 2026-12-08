# Make Operation Qty read-only and filled only from SAP

Note: the Operation Qty field in the screenshot is on the Work Order **External Processing** popup (opened from an operation), not on the Measuring Document screen, so I'll change it there.

## What changes
- **Operation Qty** and its unit box become locked in Create, Change and Display: users can't type in them, click into them or tab into them, and they get a grey "disabled" background in every mode.
- Their values come only from the SAP reply for that operation (quantity `MENGE`, falling back to `ANZZL`; unit `MEINH`, falling back to `ARBEH`). They no longer use values from the screen's own operation row or its built-in blank defaults (for example a placeholder 0). If SAP sends nothing, the boxes stay empty.

## Not changed
Price, Per, the services table, what gets saved to SAP, request/reply formats, and all other Work Order behavior stay the same. Operation Qty was never sent from this popup, so saving isn't affected.

## Technical details
- `src/pages/CreateWorkOrder.tsx` (~line 1252): set `quantity` to `pickByAliases(row, ['MENGE','ANZZL'])` and `unit` to `pickByAliases(row, ['MEINH','ARBEH'])` (configured/live SAP row only), dropping `op?.NumberOfPersons` / `op?.Unit`.
- `src/components/work-orders/OperationExternalDialog.tsx` (line 117): both inputs get `readOnly`, `tabIndex={-1}`, `aria-readonly`, and `bg-muted text-muted-foreground cursor-not-allowed pointer-events-none`, in every mode (not only when `readOnly`).
- Update `src/test/OperationExternalDialog.test.tsx`: in edit mode, typing doesn't change Operation Qty, and the field shows the supplied SAP value.
