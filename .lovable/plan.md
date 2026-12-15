# Make the Create Maintenance Order header fields the same width

## What changes

On the Create Maintenance Order screen, the header row currently gives Order Type and Order Number a narrow
width while Description stretches across the rest of the row. This plan makes all three header fields the
same width, so the row reads as one consistent set of fields.

- Order Type, Order Number and Description each take an equal share of the header row.
- Each label stays beside its own field and keeps its current text, including the required `*` marks.
- All three controls keep the same height and the same vertical alignment.
- Description keeps its multi-line behaviour and its existing data binding; only its width changes.

## What does not change

- No field values, no required marks, no F4 lookups, no order-type or priority choices.
- No change to what is sent to SAP on Save or Change.
- No change to the Change / Display order screens, the tabs below the header, or any other module.
- On a phone the fields still stack one above the other, as they do today.

## Technical details

- `src/styles/work-order-workspace.css`: the `.work-order-screen .work-order-central-fields` grid rule
  (its last declaration, currently `auto auto minmax(0, 1fr)`) becomes equal columns
  (`repeat(auto-fit, minmax(0, 1fr))`), so every header field gets the same width regardless of how many
  fields the active API configuration supplies.
- The existing narrow-screen override that collapses this grid to a single column is left in place.
- `src/pages/CreateWorkOrder.tsx` is not touched: the field markup, labels, bindings and write payloads
  stay exactly as they are.

## Verification

- The existing `src/test/WorkOrderPresentation.test.tsx` header tests still pass.
- A new test asserts the three header fields render at equal widths.
- A controlled browser check at desktop width and at 390 px confirms the row looks consistent, the fields
  still accept input, and no SAP request is sent by the layout change.
