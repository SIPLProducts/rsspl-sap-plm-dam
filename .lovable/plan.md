# Make Operation Qty editable in the Work Order External Processing popup

## What changes
- Operation Qty and its unit box become normal white boxes, matching Price and Per (no grey background, no "not allowed" cursor), in Create and Change.
- Users can type in them; on OK the typed values are kept with that operation and sent on Save like the other popup fields.
- Boxes still start with the value SAP returned for that operation (empty on Create) - no sample data comes back.
- In Display mode they stay read-only, styled the same as the other Display fields.

## Not changed
Price, Per, Material Group, Purchasing Group, Services table, other screens and SAP request formats.

## Technical details
- `OperationExternalDialog.tsx`: render Operation Qty via the existing `box()` helper under key `MENGE` and the unit under `MEINS`, seeding `values` from the `quantity`/`unit` props when the draft has no value; remove the forced `readOnly`/`tabIndex={-1}`/`pointer-events-none`/`bg-muted` classes.
- Values flow through the existing `onConfirm(text, values)` drafts; `MENGE`/`MEINS` are already in `EXTERNAL_OPERATION_KEYS` for Change. Confirm the Create builder also carries them; add them to its external field list if missing.
- Update `src/test/OperationExternalDialog.test.tsx`: in edit mode typing changes Operation Qty and OK returns `MENGE`; in Display it stays read-only.
