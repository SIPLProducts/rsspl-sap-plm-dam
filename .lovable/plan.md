# Purchasing Group search in the External popup

## What you will get
- In the Operation External popup, the first Purchasing Group box (EKGRP, the one before the "/") gets a search button, like the one already next to Purchasing Organization.
- The list comes live from SAP's search reply (`ekgrp`), e.g. "001 - Einkäufer 1", "002 - Einkäufer 2". No fixed values.
- Picking a value fills the box; it is sent to SAP in the same Purchasing Group field (EKGRP) as today. Typing by hand still works; the button is hidden when the popup is read-only.
- It reuses the same single SAP search reply as Maintenance Activity, Revision and Purchasing Organization (2-minute wait, loaded once per session), so no extra slow call.

## Unchanged
- Purchasing Organization box and its search, all other popup fields, validations, and the Work Order Create/Change requests.

## Technical details
- `src/components/shared/SapF4PickerButton.tsx`: add `'ekgrp'` to the field type, route it through `fetchWorkOrderF4Options`, label "Purchasing group". Not added to `workOrderF4Field`, so no new buttons appear on other screens.
- `src/components/work-orders/OperationExternalDialog.tsx`: after `box('EKGRP', 'w-12')`, when not read-only, render `SapF4PickerButton field="ekgrp"` that sets `values.EKGRP`.
- Test `src/lib/sapWorkOrderEkgrpF4.test.ts`: parses the `ekgrp` list from a sample reply; shares the cached reply with other fields.
- Update the Work Order F4 rule in `src/lib/AGENTS.md` to include EKGRP.
