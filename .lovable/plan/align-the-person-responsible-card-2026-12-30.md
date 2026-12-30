# Align the Person responsible card

## Requested layout
Apply the same arrangement in Create, Change and Display Work Order:

```text
Planner Group / Planning Plant   [existing paired controls]
Work Centre / Plant              [existing paired controls]
Person Responsible               [existing field]
Maintenance Activity             [existing field and search]
Notification                     [existing field and eye, when shown]
```

Move Notification below Maintenance Activity in the left-hand column. Align the three individual field labels and value starts, with consistent compact spacing. Keep the paired rows, current field widths and heights, search buttons, card heading and theme styling unchanged. The removed Plant field remains hidden.

## Implementation
- Adjust only the Person responsible card rendering and its scoped layout styles.
- Place Person Responsible, Maintenance Activity and Notification on consecutive rows in the same column, without stretching their controls across the card.
- Retain the existing Notification input and adjacent eye button, including their current size and behavior when the value is blank or populated.
- Keep the same visible and keyboard order on smaller screens without overlap or clipping.

## Preserve existing behavior
Do not change SAP field metadata, request builders, values, defaults, validations, lookups, permissions or API mappings. Keep Notification bound to QMNUM, its existing display navigation, and Display Work Order read-only behavior. Leave every other card and screen unchanged.

## Verification
- Extend the existing Person responsible tests for the new field order in Create, Change and Display; retain existing value, lookup and navigation checks.
- Check all three running screens at desktop and phone widths in Light, Dark and Glass themes using stubbed SAP replies, with no live SAP writes.
- Compare control dimensions before and after at matching viewport sizes; confirm aligned labels/value starts, even row spacing and adjacent eye-button placement.
- Check populated and blank Notification values, editing/clearing where currently allowed, and Display read-only behavior.
- Review the latest build result. No QAS deployment is included.
