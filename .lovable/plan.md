# Operation Qty and unit from OPER_QTY / MEINS

## Cause
The Operations External Processing popup gets its Operation Qty from the operation's MENGE or ANZZL (No. of Capacities, here 0) and its unit from MEINH or ARBEH (the Work unit, here STD). So it shows "0 STD" instead of SAP's OPER_QTY and MEINS.

## Change
- Operation Qty reads `OPER_QTY` first, then the existing MENGE / ANZZL.
- The unit reads `MEINS` first, then the existing MEINH / ARBEH.
- Applies to Display and Change; a value the user typed in the popup still wins.
- Nothing sent to SAP changes.

## Technical details
- `CreateWorkOrder.tsx` ~line 1312: `quantity` aliases `['OPER_QTY','MENGE','ANZZL']`, `unit` aliases `['MEINS','MEINH','ARBEH']`, skipping blank values.
- Add a test asserting OPER_QTY 1.000 / MEINS AU win over ANZZL 0 / ARBEH STD.
