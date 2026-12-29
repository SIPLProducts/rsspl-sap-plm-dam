# Restore the original Work Order field alignment

## What caused the change
The last update did more than rearrange fields: it replaced the first four individual field rows with combined-label groups and added larger inputs, rounded corners, different font sizes, extra spacing and plant descriptions. That changed their alignment relative to the remaining fields in the Person responsible card.

## Correction
Restore the original compact field presentation in Change Work Order while keeping this order:

```text
Planner Group       [value]    Planning Plant    [value]
Main Work Center    [value]    Maintenance Plant [value]
```

- Restore each field's individual visible label and its original label-to-input alignment.
- Restore the original input height, widths, corner shape, font size, row spacing and search-button placement, matching the other fields in the card.
- Include the latest width request: reduce the enlarged Planner Group, Planning Plant, Main Work Center and Maintenance Plant controls to the original compact field widths, consistent with the neighboring controls. Preserve room for existing search buttons; do not resize unrelated fields.
- Remove the newly added combined labels, slash separators and plant-description column, which were not part of the original Work Order presentation.
- Preserve the original narrow-screen stacking behavior.
- Keep the remaining Person responsible fields in their existing positions. Leave the other cards, summary header, Create and Display unchanged.

## Preserve functionality
Keep all loaded values, manual entry, F4 searches, keyboard handling, required indicators, validations, automatic behavior and existing SAP bindings unchanged. Retain IWERK for Planning Plant and SWERK for Maintenance Plant; do not modify API requests or write mappings.

## Technical changes
- Remove only the last update's paired-field rendering path and its unused plant-name import from `src/pages/CreateWorkOrder.tsx`, so the four fields use their original shared renderer again. Their existing slot order already matches the order above.
- Remove only the newly added paired-field rules from `src/styles/work-order-workspace.css`; use the original card styles rather than another override.
- Adapt the paired-field tests to locate the restored individual controls and retain checks for distinct plant values, manual edits, F4 selection and original plant defaulting.

## Verification
- Compare the corrected card against its pre-update alignment and styling, including input height, label positioning, field order and search buttons.
- Verify the four restored controls use the original field-column sizing rather than the added wide paired-row proportions.
- Check Light, Dark and Glass at desktop, tablet and phone sizes for alignment and overflow.
- Run focused field-control tests and check compilation.
- Confirm the other fields and screens are unchanged. No live SAP writes or QAS deployment.
