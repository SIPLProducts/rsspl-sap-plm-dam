# Lock Functional Location Description and Equipment Description (Work Order)

## What you will see
- On Work Order Create and Change (Technical Object box), **Functional Location Description** and **Equipment Description** become locked grey boxes — you can't type in them.
- They still fill automatically when you pick a Functional Location or Equipment (search or Enter), and show SAP's text on Change/Display.
- Display screen looks the same (already read-only), now also grey.

## Unchanged
- Functional Location and Equipment boxes, their search buttons, what goes to SAP, field mappings and all checks.

## Technical details
- `src/pages/CreateWorkOrder.tsx` only: in `sapSlotControl` (and the fallback draft-input path) treat slots whose aliases include `PLTXT`/`TPLNR_DESCRIPTION` or `EQKTX`/`EQUNR_DESCRIPTION` as `readOnly` + `tabIndex={-1}` + `bg-muted`, and suppress their F4 button. Values still come from the existing lookup/live-row path, so state and payloads are untouched.
