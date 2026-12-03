# Work Order Operations: Work Unit and Duration Unit default to H

## What changes (Create screen)
- Every operation row, including the first one and rows added with Add, starts with Work Unit (ARBEH) = H and Duration Unit (DAUNE) = H.
- You can still type a different unit. Whatever is shown is what goes to SAP under the same ARBEH/DAUNE keys.
- Change and Display keep showing SAP's values. Control Key PM01, the Work calculation and numbering are unchanged.

## Technical details
- `src/lib/workOrderControlKeys.ts`: add `DEFAULT_WORK_ORDER_OPERATION_UNIT = 'H'`.
- `src/pages/CreateWorkOrder.tsx`:
  - Extend the defaults in `blankVisibleRowValues` to `{ STEUS, ARBEH: 'H', DAUNE: 'H' }`. This covers matching aliases such as UN_WORK and DURATION_NORMAL_UNIT when they are visible keys.
  - In `addOperation`, set `ARBEH`/`Unit` to H instead of blank. The DAUNE default already comes from `blankVisibleRowValues`.
- Add a small test for the defaults and run the Work Order tests.
