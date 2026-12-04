# Material Group search in the External popup

## What you will get
- In the Operation External popup, the Material Group box gets a search button, like Purchasing Group and Purchasing Organization.
- The list comes live from SAP's search reply (`matkl`), e.g. "8101 - INV-Biologics". Blank entries SAP sends are skipped. No fixed values.
- Picking a value fills the box; it is sent to SAP in the same Material Group field (MATKL) as today. Typing by hand still works; the button is hidden when the popup is read-only.
- Reuses the same single SAP search reply as the other pickers, so no extra slow call.

## Unchanged
- All other popup fields, validations, and the Work Order Create/Change requests.

## Technical details
- `SapF4PickerButton.tsx`: add `'matkl'` to the field type, route via `fetchWorkOrderF4Options`, label "Material group" (not added to `workOrderF4Field`, so no buttons on other screens).
- `OperationExternalDialog.tsx`: after `box('MATKL', 'w-24')`, when not read-only, render `SapF4PickerButton field="matkl"` setting `values.MATKL`.
- Test `src/lib/sapWorkOrderMatklF4.test.ts`: parses `matkl`, drops the blank row.
- Update Work Order F4 rule in `src/lib/AGENTS.md` to include MATKL.
