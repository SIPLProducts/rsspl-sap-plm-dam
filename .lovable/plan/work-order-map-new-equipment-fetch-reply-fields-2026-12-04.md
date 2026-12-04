# Work Order: map new Equipment Fetch reply fields

When you enter an Equipment number, SAP's Equipment Fetch reply now also has TPLNR_DESCRIPTION, EQUNR_DESCRIPTION and WERKS. Today the app reads only TPLNR, ARBPL, INGRP, IWERK and VAWRK, so these three are ignored.

## What changes
| SAP reply field | Fills |
|---|---|
| TPLNR_DESCRIPTION | Technical Object → Functional Location Description |
| EQUNR_DESCRIPTION | Technical Object → Equipment Description |
| WERKS | Operations → Plant (WERKS) on rows where Plant is still empty |

Existing mappings stay exactly as they are (Functional Location, Main Work Center, Planner Group, Planning Plant, Work Center Plant). Values you already typed are never overwritten, matching current behavior. Nothing hardcoded; the request sent to SAP is unchanged.

## Technical details
- `src/lib/sapWorkOrderEquipmentFetch.ts`: add `TPLNR_DESCRIPTION`, `EQUNR_DESCRIPTION`, `WERKS` to `equipmentResponseFields` (detection of the data row still works with the old keys).
- `src/pages/CreateWorkOrder.tsx` equipment lookup targets: `TPLNR_DESCRIPTION → PLTXT` and `EQUNR_DESCRIPTION → EQKTX` (configured header field if present, else the display draft key the slot already reads). `WERKS` sets the operation Plant column only on rows whose plant is blank, via the existing operation update path, and is kept as the default for rows added afterwards (same pattern as Main Work Center inheritance).
- Test: normalizing the provided reply returns all 8 values; descriptions land in the description slots; WERKS fills empty operation rows only.
