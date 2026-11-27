# Mandatory Operation Number in Work Order Components

## What changes
- The Components tab's existing "OpAc" column becomes **Operation No. \*** and is editable on every component row (Create and Change screens). No new columns or layout changes.
- Saving (Create or Change) is blocked when any component row has an empty Operation Number; a message names the row (e.g. "Component item 20: Operation Number is required") and the cell is highlighted.
- The value entered is sent as `OPER_NO` on each component row in the request, exactly as in your sample (e.g. `"OPER_NO": "10"`), for both existing (`COM_ACT: CHANGE`) and new (`COM_ACT: CREATE`) rows.
- Existing components loaded from SAP prefill the field from SAP's `OPER_NO` value.

## Technical details
- `workOrderComponentColumns.ts`: add `OPER_NO` as first alias of the operation column so it binds to the template's `OPER_NO` field; relabel.
- `sapWorkOrderChange.ts`: component rows take OPER_NO from the screen value first, then live SAP, then the current first-operation fallback (only when blank, which validation now prevents on save).
- `sapWorkOrderCreate.ts`: ensure component OPER_NO from the screen is placed in the Create payload.
- `CreateWorkOrder.tsx` (shared Create/Change form): pre-save validation for blank component Operation Number.
- Tests: payload carries entered OPER_NO per row; save rejects a blank one.
