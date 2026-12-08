# Fix "Component item 0010: Operation Number is required" on Work Order Change

## Why it happens
Save checks each component's Operation Number by reading only the SAP field `OPER_NO`. The updated Change Work Order request (your latest sample) links components to operations with `ACTIVITY` (e.g. "0010") and has no `OPER_NO`. So the check finds nothing and blocks Save, even though the component already belongs to operation 0010.

## Fix
- Save's Operation Number check reads the component's operation from `OPER_NO`, or `ACTIVITY`/`VORNR` when that is what the screen/SAP row uses (including the value SAP returned for the existing component).
- When passing the screen value into the request, write it into the key the configured request already uses (`ACTIVITY` in the new shape, `OPER_NO` in older shapes) — no new keys added.
- If a component truly has no operation, the same error still shows.

## Unchanged
Create screen, other validations, CREATE/CHANGE/DELETE line markers, payload shape, SAP connection.

## Checks
Add a test: Change component with `ACTIVITY: "0010"` and no `OPER_NO` passes the check and sends `ACTIVITY: "0010"`; a component with neither still errors.
