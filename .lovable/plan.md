# Fix "Enter an activity number" on Work Order Create Save

## What is happening
The message comes from SAP, not the app. SAP links each component to an operation via the component's `ACTIVITY`. Operations are sent padded to 4 digits ("0010"), but the component's Operation No. is sent exactly as shown/typed (e.g. "10"). SAP cannot match "10" to operation "0010", so it rejects the order. (Unconfirmed until we see the outgoing payload, but it is the only gap between how operations and components send that number.)

## Fix
1. When Save writes each component's Operation No. into the request, pad numeric values to 4 digits ("10" -> "0010"), the same way operations already do. Applies to Create and Change. Non-numeric values are left as typed.
2. Before sending, if a component's Operation No. does not match any operation on the Operations tab, show "Component item 0010: Operation No. 0030 does not exist in Operations" and send nothing.
3. No other payload fields, screens or APIs change.

## Check
- Add a test: Create with operation 0010 and a component with Operation No. "10" sends `ACTIVITY: "0010"`; a component pointing to a missing operation is blocked.
- Run existing Work Order tests.

## Technical details
- `src/lib/workOrderComponentOperNo.ts`: pad in `applyWorkOrderComponentOperNos`; add `unknownComponentOperNo(operNos, operationNos)`.
- `src/pages/CreateWorkOrder.tsx` (~line 745): call the new check after the "required" check.
