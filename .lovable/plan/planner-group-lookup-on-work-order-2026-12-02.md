# Planner Group lookup on Work Order

## What changes
- The Planner Group box in Work Order Create and Change ("Person responsible" section) gets the same lookup button already used next to Functional Location and Equipment.
- Clicking it opens a searchable popup listing every Planner Group SAP returns, e.g. "001 - Others", "OPR - Operations PG", "MEC - Mech.PG". Blank entries are skipped.
- Picking one puts its code (e.g. `OPR`) into the Planner Group box. You can still type in the box yourself.
- Display stays read-only with no lookup button.

## What stays the same
- No new API. The list comes from the same F4 lookup Notifications already uses: the `ingrp` list in the existing `f4_help/f4help` reply, called once and then remembered.
- The value goes to SAP in the same Planner Group field as today, so Create and Change requests to SAP don't change. Checks such as the required star don't change either.
- The Functional Location and Equipment lookups don't change.

## Technical details
- `SapF4PickerButton.tsx`: widen `field` to `'tplnr' | 'equnr' | 'ingrp'`. `workOrderF4Field` maps `INGPR`, `INGRP` and `PLNGRP` to `'ingrp'`. Add `workOrderF4Label(field)` that returns Functional location, Equipment or Planner group.
- `CreateWorkOrder.tsx` (two render sites, lines ~912 and ~1006): replace the label ternary with `workOrderF4Label(f4)`. The picker's existing `onSelect` → `onChange` sends the code through the current field path.
- Reuse `fetchFunctionalLocationF4Options('ingrp')`. It already reads `code`/`text` items.
- Test: normalising the uploaded `ingrp` sample returns `OPR` with "Operations PG" and drops the blank row. The field mapping returns `'ingrp'` for `INGPR`.
