# Fix Work Order Planning field population

## Confirmed findings
The supplied Work Order response contains a nested `PLANNING` object. The app preserves the original response and already reads that object, but its shared Planning field catalog does not recognize four returned names:

| Form field | Currently recognized name | SAP name in the screenshot | Screenshot value |
| --- | --- | --- | --- |
| MaintenancePlan | WARPL | MNTPLAN | 200000000043 |
| Call Number | ABNUM | CALL_NO | 13 |
| MaintItem | WAPOS | MAINTITEM | 50 |
| Completion Date | COMPL_DATE | PRODUCTION_FINISH_DATE | 2027-01-01 |

Order Reference and the three Task List fields already recognize the returned names, explaining why they populate in the screenshot. `Previous Call` has no corresponding value in the shown response; it must remain blank unless SAP returns one. This is a field-binding issue, not evidence that a database repair or API path change is required. The screenshot is Change Maintenance Order; Change and Display use the same presentation catalog.

## Implementation
1. Extend the shared Planning catalog with the four confirmed SAP response aliases, retaining existing aliases for older responses.
2. Ensure both configured-field and presentation-only rendering paths use the full alias list to read the live Planning value before falling back to untouched template defaults. Keep explicit user edits, including clears, authoritative. Scope any required fallback adjustment to Planning fields.
3. Keep existing date formatting, leading zeros in identifiers, and numeric zero values intact. Do not derive Previous Call from Call Number or Order Reference.
4. Preserve Create blank defaults, Display read-only behavior, existing validations and write contracts. Response aliases are read bindings only: do not add them to Create/Change payload builders, extend saved templates, change SAP settings, or issue additional requests.

## Verification
- Add focused regression tests using the supplied nested Planning response for each corrected field, plus the already-working Order Reference and Task List fields.
- Cover legacy aliases, numeric zero, missing values, date formatting, configured versus presentation-only fields, and preservation of user edits/clears.
- Check Change and Display in the browser with a simulated matching Work Order response, including the Planning tab and read-only Display controls. Check Create remains blank without user input.
- Run relevant Planning/presentation and payload regression tests, and check the latest build result. Do not perform live SAP writes.

## Technical scope
Primary files: `src/components/work-orders/workOrderPresentation.ts`, the Planning rendering paths in `src/pages/CreateWorkOrder.tsx` if required, and focused tests beside existing Work Order tests. No database, middleware, endpoint or deployment changes are needed for this fix.

## Acceptance criteria
All four returned Planning values appear in Change and Display; existing populated fields remain unchanged. Previous Call stays empty when absent. SAP request mappings and other tabs retain their existing behavior. The screenshot values are test fixtures only, never hardcoded app defaults.
