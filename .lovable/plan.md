# Fix: Calculation Key dropdown not showing

## Why it happens
The dropdown was added only for the case where the saved Work Order API body (in API Settings) contains the SAP field `INDET`. The current Create/Change API body has no `INDET`, so the screen falls back to the plain text box it used before. This also means the Calculation Key value is not sent to SAP today.

## Fix
- Show the same dropdown (0 Maintain manually, 1 Calculate duration, 2 Calculate work, 3 Calculate number of capacities) in the Calculation Key column in every case in Create and Change.
- When the API body has `INDET`, the picked code goes to SAP as before.
- When it does not, the choice is kept on screen only, as the text box is today, so the request sent to SAP stays the same. To send it to SAP, add `"INDET": ""` to the OPERATIONS rows of the Create/Change Work Order API body in API Settings.
- In Change, an existing order still shows the SAP value. Display stays read-only.

## Technical details
- `CreateWorkOrder.tsx` operations cell, `!field` branch: when `col.aliases` includes `INDET` and not Display mode, render the select bound to `uiFields[draftKey]` (fallback live row value), reusing `calculationKeyOptions`.
- No payload, template or validation changes.
