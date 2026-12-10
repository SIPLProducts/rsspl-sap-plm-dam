# Remove Services section from the Component External Processing popup

When Item Category N is chosen on a Components line, the External Processing popup currently shows a Services table (Line, Service No., Short Text, Quantity, Unit, Gross Price, Currency, Cost Element, Net Value, Total Net Value, Add line). This section will be hidden for Components only.

## What stays the same
- The Operations tab popup keeps its Services section exactly as today.
- All other fields in the Component popup stay as they are.
- No change to what is sent to SAP (component popup values are screen-only already), validations or API integrations.

## Technical details
- `OperationExternalDialog.tsx`: add an optional `hideServices?: boolean` prop; when true, skip rendering the Services tab header, table, total and "Add line" block (lines ~141-155).
- `CreateWorkOrder.tsx` (component dialog, ~line 1293): pass `hideServices`. Operation dialog untouched.
- Verify: Component N popup shows no Services section; Operation popup still does; existing dialog tests pass.
