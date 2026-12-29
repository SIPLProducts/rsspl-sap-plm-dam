# Match the Work Order paired-field layout

## Scope
Update only the first two rows of the Person responsible card in Change Work Order to match the first screenshot. Leave the top summary header, the remaining card fields, Create and Display unchanged.

## Layout
Arrange the fields as two full-width, vertically stacked rows:

```text
Planner Group / Planning Plant   [Planner Group] / [Planning Plant]    Plant description
Work Centre / Plant             [Main Work Center] / [Maintenance Plant] Plant description
```

- Use one combined visible label at the left of each row, matching the reference wording.
- Align the first controls, slash separators, plant controls and descriptions in consistent columns across both rows.
- Match the reference's rounded control appearance, comfortable control height, label width and vertical spacing, within the existing Work Order theme.
- Keep the current values, required indicators, individual accessible control names, keyboard entry and search controls.
- Allow descriptions to wrap and use a compact stacked arrangement on phones without clipping controls or causing horizontal overflow.
- Render each of the four existing fields once; keep all other Person responsible fields in their existing order and layout.

## Preserve behavior
The existing card currently renders these four fields separately in a two-column grid. Group their presentation without changing how values are loaded or saved.

- Planner Group retains its configured binding and existing aliases.
- Planning Plant retains its existing IWERK binding.
- Main Work Center retains its existing configured binding and current code resolution.
- The second row retains the existing Maintenance Plant field and SWERK binding; do not replace it with VAWRK or another Plant key merely to match the combined visible label.
- Retain existing manual entry, F4 searches, lookup feedback, validations and read-only behavior. Do not replace existing entry/search functionality with a new selection-only control.
- Plant descriptions are response-only presentation. Use the existing plant-master name for the corresponding code when available; leave unknown names blank. Never copy sample codes or descriptions from the screenshots into form values.
- Do not alter SAP requests, payload builders, API settings, automatic field behavior or the recently corrected summary-header mappings.

## Technical changes
- In `src/pages/CreateWorkOrder.tsx`, add a Change-only paired-row rendering path for the four relevant `sap-person` slots, reusing their existing controls and handlers. Keep unique IDs and individually accessible labels while displaying the combined row labels.
- In `src/styles/work-order-workspace.css`, scope alignment, spacing and control appearance to those paired rows only.
- Reuse `getPlantName` from `src/lib/sapPlantMaster.ts` for display-only plant descriptions; no new SAP reads or stored data.

## Verification
- Check loaded values and edits for all four fields, including differing Planning Plant and Maintenance Plant codes, blank values and unknown plant names.
- Confirm existing F4 and keyboard handling remain available and changes still reach the same bindings.
- Check row order, column alignment, description wrapping and overflow at desktop, tablet and phone sizes in Light, Dark and Glass themes.
- Run the relevant Work Order field-control tests and check compilation.
- Confirm Create, Display, the summary header and the other Person responsible fields are unchanged. No live SAP writes or QAS deployment are required.
