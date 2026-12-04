# Material (Component) F4 search in Work Order Components tab

## What you will see
- A search button next to each Material box in the Components table (Create and Change; hidden on Display).
- It lists Material values sent live by SAP's Work Order F4 response (`matnr`), e.g. "000000000000000253 – AFRF1 PPE". No built-in values.
- Picking a value puts it into that row's Material box, then runs the same Component Fetch that already happens when you type a material and press Enter (fills Description, Unit, etc.).
- Typing a material manually still works exactly as today.
- The chosen value goes to SAP as the row's existing `MATNR`, the same way a typed value does.

## Technical details
- `src/lib` Work Order F4 reader: add `matnr` to the supported fields (same shared, cached, 120 s response used by ilart/revnr/ekorg/ekgrp/matkl/asnum).
- `SapF4PickerButton.tsx`: add `'matnr'` to the field union, route it to `fetchWorkOrderF4Options`, label "Material".
- `CreateWorkOrder.tsx` Components cell (`isMaterialCell`): wrap the Input with the picker when not Display; `onSelect` calls the existing update path for `MATNR` then `lookupComponent(idx, value)` (add an optional value override so the lookup uses the picked value without waiting for state).
- No change to payload builders, OP_ACT/COM_ACT logic, validations or other F4 lists.
- Add a test that reads Material options from the sample `matnr` list; update the F4 rule in `src/lib/AGENTS.md` to include MATNR.
