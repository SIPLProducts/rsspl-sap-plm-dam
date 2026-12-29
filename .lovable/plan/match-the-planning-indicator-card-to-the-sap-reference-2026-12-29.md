# Match the Planning Indicator card to the SAP reference

## Confirmed current state

- `src/components/work-orders/workOrderPresentation.ts` defines the Control → Planning indicator card with one `Indicator` select bound to `ORDPLANID`; its current options are `1 – Planned` and `2 – Unplanned`.
- `src/pages/CreateWorkOrder.tsx` handles `ORDPLANID` through a shared control in `sapSlotControl`, synchronizing it with Administrative data → Order Planning ID and retaining edits across tabs.
- `src/test/WorkOrderIndicator.test.tsx` verifies loaded IDs 1/2, blank/unsupported values, Create/Change synchronization, Display read-only behavior, and Create/Change payload preservation.
- The supplied SAP reference shows three vertically stacked radio choices: Planned order, Immediate order, and Unplanned order. You selected Immediate order as code 3.

## Implementation

1. **Use the SAP field display**
   - Change only the Planning indicator slot to a radio group with `Planned order` → `1`, `Immediate order` → `3`, and `Unplanned order` → `2`.
   - Keep the existing `ORDPLANID` alias and shared `sapSlotControl` binding; do not add a second field or change Administrative data → Order Planning ID.
   - Extend the `ORDPLANID` control path to render the radio choices while preserving loaded values, blank/unsupported-value handling, tab synchronization, and Display read-only behavior. A blank or unrecognized value must not silently become another choice.

2. **Match the SAP card presentation**
   - Add a narrowly scoped class for the Planning indicator section and radio list.
   - Present the three choices as compact, vertically stacked rows with aligned radio controls and readable labels, consistent card padding and spacing, and the existing Work Order theme.
   - Remove the dropdown-only presentation and its separate `Indicator` label; leave Administrative data, Parameters, and all other Control cards and fields unchanged.

3. **Preserve behavior and mappings**
   - Keep Create/Change request construction, configured templates, CSRF/write behavior, validations, and all other fields untouched.
   - Ensure the new code 3 is sent through the same existing `ORDPLANID` mapping as codes 1 and 2; do not introduce a new API key or payload field.

## Tests and verification

- Update `src/test/WorkOrderIndicator.test.tsx` for radio roles and the three choices, including code 3 selection, shared Order Planning ID synchronization, blank/unsupported values, Display read-only behavior, and Create/Change payload preservation.
- Update `src/test/workOrderControlLayout.test.ts` to reflect the radio slot and labels.
- Run the focused Planning/Control tests and the wider Work Order regression set; read the latest build-errors entry.
- In the running app, verify Create, Change, and Display Control → Planning indicator in Light, Dark, and Glass at desktop and phone widths: all three choices render, selected values are correct, edits synchronize, Display cannot be edited, and neighboring cards remain unchanged.
- Use a temporary test account with stubbed SAP data for browser checks; make no live SAP writes and do not deploy to QAS.
