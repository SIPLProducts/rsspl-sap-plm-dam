# Additional Data tab — SAP Header Detail layout

Applies to Create and Edit Work Order. Only the Additional Data tab's look changes.

## What you will see
**Organization box**: one column, SAP style. Label on the left, a short code box, and a description box next to it where SAP shows one:
- Company Code [code] [company name]
- Controlling Area [code] [area name]
- Responsible CCtr [code] [cost center name]
- Profit Center [code] [profit center name]
- Object Class [box]
- Processing group [small box]
- WBS Element [box]
- Project Definition [box]
- Subnetwrk of/Oprtn. [network] / [operation]
- Ref. Element PM/PS [box]

**Component Maintenance Cockpit Control box**: one row with Order Code [small box], Priority [box] and Prio.Manually Chgd as a tick box (not a round button).

- The label "BUKRS" is fixed to read "Company Code". SAP's labels are used everywhere.
- Every box can be typed into. Description boxes are filled from SAP's live data when it sends them (BUTXT, KTEXT, cost center and profit center text). They never come from values written into the app.
- Object Class stays a typeable box. A dropdown would need SAP's list of values, and no API provides it.

## Data rules
- Fields already in your Create/Change Work Order API settings (e.g. BUKRS) still go to SAP exactly as today.
- The new description boxes, the operation box after "/", and any field your API settings don't include stay on screen only and are not sent to SAP.
- Other tabs, Save, validations and requests are unchanged.

## Technical details
- `workOrderPresentation.ts`: add an optional `layout: 'sap-rows'` and per-slot `textAliases` / `pairAliases` / `kind: 'checkbox'` / `size` on the two Additional sections. Add aliases for the description texts (BUTXT, KOKRS_TXT/KTEXT, KOSTV_TXT, PRCTR_TXT) and the second subnetwork box (APLZT).
- `CreateWorkOrder.tsx` `renderSapSection`: when `layout === 'sap-rows'`, render the label/code/text grid, using the slot label for mapped fields. Unmapped extras use `uiFields` draft state, as other screen-only fields do.
- Add a test that the Additional sections keep SAP's order and labels.
