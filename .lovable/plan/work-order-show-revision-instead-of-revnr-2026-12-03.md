# Work Order: show "Revision" instead of "Revnr"

## What changes
Wherever the Work Order screens show the field REVNR (list columns, extra fields on Create, Change and Display), the label reads **Revision** instead of the auto-generated "Revnr".

## What stays the same
- The field key REVNR, the values and everything sent to SAP.
- The header "Dates" section already shows "Revision", so nothing changes there.

## Technical details
- `src/lib/sapFieldLabels.ts`: add `REVNR: 'Revision'` to `WORK_ORDER_FIELD_LABELS`. Screens that use `workOrderFieldLabel(key) ?? humanizeSapField(key)` will pick it up.
- Add a small test in `src/lib/sapFieldLabels.test.ts` checking that `workOrderFieldLabel('REVNR')` returns "Revision".
