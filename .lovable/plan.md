# Remove Serial No. and Assembly from the Object List

## What changes
On the Objects tab of Work Order Create, Change and Display, the Object List no longer shows the **Serial No.** and **Assembly** columns. All other columns stay in the same order. Any values SAP has for them are still kept and sent exactly as before.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts` (Object List section): remove the `Serial No.` (SERNR) and `Assembly` (BAUTL) column entries. Display-only; payload builders do not use this column list.
