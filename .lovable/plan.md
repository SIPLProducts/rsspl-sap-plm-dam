# Add IC (Item Category) picker to Work Order Change – Components

## Goal
In Work Order Change → Components, the IC box currently shows as a plain text box (only the browser's "L / N" history appears). Make it show the same Item Category picker the Create screen uses (C, L, M, N, R, T with descriptions).

## What changes
- Change screen IC cell uses the exact same picker and option list as Create.
- The current SAP value stays pre-selected; a value not in the list is still shown and kept.
- Picking a value goes through the same existing component edit path, so the Change request and its CHANGE/CREATE/blank flags work exactly as today.

## Not changed
Create and Display screens, other component columns, API payloads, SAP Change logic, validations, layout.

## Technical details
- In `src/pages/CreateWorkOrder.tsx` the components cell renderer has a branch for fields bound under `ui.` (rendered with `WorkOrderDraftInput`) that runs before the Item Category `<select>` branch, so in Change mode the IC column falls into the plain input. First step: confirm which branch the Change IC cell hits in the browser.
- Fix: in that branch, when the column is Item Category (`ITEM_CAT`/`POSTP`) and not Display mode, render the same `<select>` with `itemCategoryOptions(current)`, writing to the same `uiFields` key the input uses today (so the existing translation onto Change keys is untouched).
- Verify with Playwright on the Change screen that the IC picker appears, keeps the live value and updates on selection; check build.
