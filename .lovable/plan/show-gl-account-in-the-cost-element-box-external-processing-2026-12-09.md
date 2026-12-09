# Show GL_ACCOUNT in the Cost Element box (External Processing popup)

## What changes
The Services table's Cost Element column already reads `GL_ACCOUNT`. The Cost Element box in the upper External section of the same popup still only reads `SAKTO` / `COST_ELEMENT`, so it stays empty when SAP returns `GL_ACCOUNT`.

- Add `GL_ACCOUNT` as an extra source for that Cost Element box, so Display and Change show SAP's value.
- Existing sources (`SAKTO`, `COST_ELEMENT`) are kept and checked first. Nothing sent to SAP changes.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: `EXTERNAL_FIELD_ALIASES.SAKTO` becomes `['SAKTO', 'COST_ELEMENT', 'GL_ACCOUNT']`.
- Add a small test: a live row with only `GL_ACCOUNT` fills the Cost Element box.
