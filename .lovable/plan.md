# Control Key dropdown in Work Order Operations

## What changes
- In Create and Change, the Control Key cell on each Operations row becomes a dropdown with exactly two options: **PM01** and **PM03**.
- Starts blank on new rows ("Select"). Editing an existing order shows the value SAP returned; if SAP returns a code other than PM01/PM03, it is still shown as a selected option so nothing is lost.
- Display stays read-only with its existing Plus button and Enter to open Services.

## Preserved
- Only the code (PM01 / PM03) is sent to SAP in the same STEUS field; payload shape unchanged.
- Pressing Enter on the Control Key dropdown still opens the Services popup in Create/Change.
- Work Center lookup that auto-fills blank Control Keys keeps working (it fills the dropdown value).
- Existing validations unchanged.

## Technical details
- `src/pages/CreateWorkOrder.tsx` operations cell (STEUS branch, non-Display): replace `Input` with a native styled `<select>` (compact h-7 to fit the grid) using the same `onChange` path (`updateOperation` / `updateConfiguredValue`) and same Enter handler.
- Options list in a small constant `WORK_ORDER_CONTROL_KEYS = ['PM01','PM03']`, plus the current value when it isn't in the list.
- Save the allowed options to project memory; add a tiny test asserting the option list.
