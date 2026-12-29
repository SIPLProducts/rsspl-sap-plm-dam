# Match Main Work Center in the Change Work Order header

## Confirmed findings
- The supplied screenshots show Main Work Center as `3750` in the top header and `3750OP` in the Person responsible card.
- The top header currently reads `GEWRK` directly. The Person responsible card uses the Work Center form binding, which loads the work center code from `VAPLZ` or `MWRK_CENT` before falling back to the normalized order value.
- Existing detail-response tests contain both numeric `GEWRK` and alphanumeric `VAPLZ`. Reading `GEWRK` directly can therefore display a different value from the editable field.
- No Main Work Center description mapping is defined for the Person responsible card in the inspected layout. The screenshots do not establish which SAP field supplies its description.

## Proposed changes
1. Make the Change Work Order header display Main Work Center from the same current value used by the Person responsible card. Preserve user edits and the existing header row position.
2. Inspect the selected order's existing read response and any already-loaded lookup data to confirm the Work Center description source. Use only a description belonging to that same work center; do not use the order description or invent text.
3. Show the work center code with its available description in a compact, aligned format. If SAP provides no description, show the correct code alone. Keep long descriptions readable with natural wrapping.
4. Keep the existing Person responsible input, search control, editing behavior, validations and write mappings unchanged. Limit the presentation change to Main Work Center in the Change header; leave other fields and Create/Display layouts unchanged.

## Technical details
- Use the existing Work Center binding/current form value for the header rather than changing the shared raw-header accessor or SAP row normalization.
- Keep the header's `GEWRK` layout identifier so its grid placement is unaffected; the display source need not be the request key.
- Confirm description aliases from actual read data before adding a narrowly scoped response-only resolver. Do not introduce extra SAP requests or store description text in write drafts.
- No API Settings, request builders, endpoint selection, database migrations or server-function changes are planned.

## Verification
- Add focused coverage for a detail response with `GEWRK=3750` and `VAPLZ=3750OP`: the header and Person responsible field must show the same code.
- Cover code-only responses, confirmed matching descriptions and current Work Center edits, ensuring stale descriptions are not retained after changing the code.
- Run the relevant existing Work Center and payload tests to check that request keys and values are unchanged.
- Check Change Work Order at desktop, tablet and phone sizes in Light, Dark and Glass themes, including long descriptions and missing values.
- Review compilation results after implementation. Do not submit a live SAP write or deploy to QAS as part of this change.
