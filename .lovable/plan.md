# Services popup: Operation Qty default 1, unit box locked

## What changes
- **Operation Qty:** shows **1** when it would otherwise be empty (new lines, or no quantity yet). A quantity already on the line or from SAP is kept; users can still change it. The 1 goes to SAP like a typed value.
- **Unit box beside Operation Qty (e.g. AU / H):** becomes read-only with a grey background. It still shows the unit from the line or SAP, and that value is still sent unchanged.
- Display screen unchanged (already read-only).

## Not changed
Any other box, layout, SAP requests, mappings, validations.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: in `initialValues()` (editable mode) set `MENGE` to `'1'` when blank; render `MEINS` with a `locked` option on `box()` (readOnly + disabled + `bg-muted` styling).
- Small test for the default-1 rule (blank -> 1, existing kept).
