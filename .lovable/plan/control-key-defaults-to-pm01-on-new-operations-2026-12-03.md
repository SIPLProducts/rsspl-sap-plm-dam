# Control Key defaults to PM01 on new operations

## What changes
- On Work Order Create, every operation row (the first row and any row added with "Add") starts with Control Key = **PM01** instead of "Select".
- The user can switch it to **PM03** from the same dropdown; the chosen value is sent to SAP as `STEUS` in `OPERATIONS`.
- Change and Display keep showing the Control Key SAP returns for existing operations (no forced PM01 on saved rows). A newly added row in Change also starts at PM01.
- All other boxes stay blank as before; the required-field check, Enter-to-open-services, the Control Key fetch and all API payloads are otherwise unchanged.

## Technical details
- `src/lib/workOrderControlKeys.ts`: add `DEFAULT_WORK_ORDER_CONTROL_KEY = 'PM01'`.
- `src/pages/CreateWorkOrder.tsx` `blankVisibleRowValues`: for OPERATIONS rows, set the STEUS key to the default instead of blank (this function is only used for the Create template and new rows, so live SAP rows are untouched).
- Tests: extend Work Order create tests — new screen's first operation has STEUS PM01; added row has PM01; after selecting PM03 the Create payload contains STEUS PM03.
