# Calculation Key dropdown (Work Order Operations)

## What changes
On the Operations tab in Create and Change, the Calculation Key box becomes a dropdown with exactly:
- 0 Maintain manually
- 1 Calculate duration
- 2 Calculate work
- 3 Calculate number of capacities

Behavior:
- Shown as "code + description"; only the code (0/1/2/3) is sent to SAP in the same field as today (INDET), so payloads are unchanged.
- New rows start blank ("Select"); existing orders show the SAP value; an unexpected SAP code still appears as an extra option so nothing is lost.
- Display stays read-only (shows the SAP value as now).
- Validations and all other fields untouched.

## Technical details
- New `src/lib/workOrderCalculationKeys.ts`: option list + `calculationKeyOptions(current)` (adds unknown current value), mirroring `workOrderControlKeys.ts`.
- `CreateWorkOrder.tsx` operations cell: add an `INDET` branch (non-Display) rendering the same native select styling as STEUS, using the existing `updateOperation` / `updateConfiguredValue` paths.
- Test `src/lib/workOrderCalculationKeys.test.ts`: four codes in order; unknown value kept.
- Append option list to the Work Order options memory.
