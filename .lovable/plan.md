# Work Order Operations: auto-number Operation No. (VORNR)

## What changes
- On Work Order Create, the first operation row gets **0010** instead of a blank box.
- Every operation row is numbered in steps of 10 (0010, 0020, 0030, ...). The **Add** button keeps giving the next number.
- If a row has no number when the form loads, it is filled with the number for its position in the list. A number SAP already sent, or one the user typed, is kept.
- The number on screen is the one sent to SAP as the operation number. Nothing else in the request changes.
- Change and Display keep the operation numbers SAP returns.
- Control Key (PM01) default, the blank boxes, the automatic Work calculation, required-field checks and Component numbering stay the same.

## Cause
When the Create screen loads, it clears every text value in the saved request template, and that includes the first operation's number. The Add button sets its own number, so rows you add show 0020 and up, but the first row stays empty.

## Technical details
- Add a small helper, `numberOperationRows(rows)`, in `src/components/work-orders/workOrderOperationNumbers.ts`. It fills an empty ACTIVITY/VORNR with `String((index+1)*10).padStart(4,'0')` and leaves filled values alone.
- In `src/pages/CreateWorkOrder.tsx`, run the template rows (`createTemplate`) and the initial `operations` state through the helper. The screen's displayed OperationNumber and the request's ACTIVITY/VORNR stay in sync.
- `addOperation` keeps adding the next number in the sequence.
- Add `src/test/workOrderOperationNumbers.test.ts`. It checks that the first row becomes 0010, rows become 0010/0020/0030, and existing numbers are kept.
