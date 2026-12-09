# Services popup: show AU beside Operation Qty

The unit box already sits beside Operation Qty, but it is empty when the line has no unit, so AU does not show.

## What changes
- **Unit box beside Operation Qty:** shows **AU** when it would otherwise be empty. A unit the line or SAP already has (e.g. H) is kept.
- It stays in the same row, right beside Operation Qty, with the same spacing as the Price / INR row.
- It stays read-only with a grey background. AU goes to SAP like the unit did before.
- Operation Qty keeps defaulting to 1.

## Not changed
Any other box, layout, SAP requests, mappings, validations. Display screen shows only what SAP has.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: in `initialValues()` (editable mode) set `MEINS` to `'AU'` when blank, via a `defaultOperationUnit` helper; keep the existing locked `MEINS` input in the Operation Qty row.
- Extend `src/test/operationQtyDefault.test.ts`: blank unit becomes AU, existing unit kept.
