# Remove highlighted fields from Work Order Additional Data tab

## What changes
On the Work Order Create/Change/Display screens, Additional Data tab:
- Organization card: remove Processing group, Maintenance Plant, WBS Element, Project Definition, Subnetwrk of/Oprtn., Ref. Element PM/PS. Keep Company Code, Controlling Area, Responsible CCtr, Profit Center, Object Class.
- Remove the entire "Component Maintenance Cockpit Control" card (Order Code, Priority, Prio.Manually Chgd).

Display-only: SAP request/response payloads stay unchanged (hidden values are still retained and sent as today). WBS Element on the Location tab stays.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts`: drop those slots from the Organization section and delete the `sap-cockpit` section.
- Update `src/test/workOrderAdditionalLayout.test.ts` to expect the reduced label list and no cockpit section; run tests.
