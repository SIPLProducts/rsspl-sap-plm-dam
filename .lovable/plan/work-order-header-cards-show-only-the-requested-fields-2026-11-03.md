# Work Order Header cards: show only the requested fields

Applies to Create, Edit and Display (they share one card list).

## Technical Object
- Functional Location (TPLNR)
- Functional Location Description (PLTXT)
- Equipment (EQUNR)
- Equipment Description (EQKTX)

Removed from card: Assembly (BAUTL).

## Person Responsible (two columns)
- Planner Group (INGRP) / Planning Plant (IWERK)
- Main Work Center (GEWRK) / Maintenance Plant (SWERK)
- Person Responsible (VERAN)
- Notification Number (QMNUM)
- Maintenance Activity Type (ILART)

Removed from card: Costs, Currency, Work Center Plant, SystCond.

## Dates
- Basic Start Date (GSTRP)
- Basic Finish Date (GLTRP)
- Priority (PRIOK)
- Revision (REVNR)

Labels use the descriptive names above with the SAP field in brackets.

## What stays the same
- Removed fields stay in the SAP request with their configured/live values; only the screen stops showing them.
- Save, Change, lookups and payloads unchanged.

## Technical details
- Edit only the `sap-reference`, `sap-person`, `sap-dates` slot lists in `src/components/work-orders/workOrderPresentation.ts`.
- Keep existing alias fallbacks so live data still fills: Planner Group keeps `INGPR`/`PLNGRP` plus `INGRP`; Main Work Center keeps `VAPLZ`/`GEWRK`/`MWRK_CENT` (VAPLZ preferred per earlier fix); Person Responsible uses `VERAN` with `PERNR` fallback; Maintenance Plant `SWERK`.
- Ordering pairs Planner Group/Planning Plant and Main Work Center/Maintenance Plant side by side in the two-column grid.
- Update `WorkOrderPresentation.test.tsx` expectations if they reference removed slots; run Work Order tests.
