# Work Order Operations: blank first row, numbers on Add

## What changes (Create screen only)
- The first Operations row opens with Operation No. empty (no automatic 0010), matching the Components tab.
- Clicking Add gives each new row the next number by position: 0020, 0030, 0040... (same as Components today).
- Whatever is in Operation No. on screen is what goes to SAP as ACTIVITY/VORNR in OPERATIONS. A number the user types is kept as typed.
- Control Key default PM01, Work calculation, F4 picker, Change and Display screens are untouched.

## Technical details
- `CreateWorkOrder.tsx`: stop running `numberPayloadOperations` on `createTemplate` and drop the `operationNumberFor(i)` fill on initial operations, so the template's first row stays blank.
- `addOperation` already numbers by position; keep it unchanged.
- Leave `workOrderOperationNumbers.ts` in place (unused helpers removed only if nothing else imports them); update its test to the new behavior.
- Run the Work Order tests and confirm in the browser: first row empty, Add → 0020, 0030.
