# Send the Services "Cost Element" (G/L Account) to SAP

## What changes
- In the Services popup, the **Cost Element** box on each service line is the G/L Account. Today its value is never sent; it will now go to SAP as `GL_ACCOUNT` on that service line, in both Create Work Order and Change Work Order.
- When a Service No. is looked up, a `GL_ACCOUNT` in SAP's reply fills the Cost Element box (alongside the existing `COST_ELEMENT` reply key).
- On Change, opening the popup already shows the saved G/L Account from SAP; editing only the G/L Account now marks that service line as CHANGE.

## Unchanged
- All other service fields, operations, components, the External box's own Cost Element, line actions and other mappings.

## Technical details
- `src/lib/sapWorkOrderCreate.ts`: services builder adds `GL_ACCOUNT: text(r.SAKTO)`.
- `src/lib/sapWorkOrderChange.ts`: `set('GL_ACCOUNT', str(line.SAKTO))` and add `GL_ACCOUNT` to the changed-field comparison list.
- `src/lib/sapWorkOrderServiceFetch.ts`: map `SAKTO` from `GL_ACCOUNT` as well as `COST_ELEMENT`.
- Small tests: Create and Change outgoing service rows carry the typed `GL_ACCOUNT`; a G/L-only edit gives `SER_ACT: CHANGE`.
