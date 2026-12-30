# Align the Notification field in Person responsible

## Requested result
Align the Notification value with the related value fields in the same right-hand column of the Person responsible card, matching the supplied screenshot’s intended consistent layout. Keep the existing field order, paired rows, card appearance and other fields unchanged.

## Confirmed current layout
The shared Work Order card renders Notification beside Person Responsible. Notification has a dedicated style that sizes its label to its text width, while neighboring fields use a fixed label column. This puts its value at a different horizontal starting point from the Plant value beneath it.

## Changes
1. Replace only the Notification-specific natural-width label treatment with the label-column spacing used by the neighboring fields in this card.
2. Keep Notification in its existing right-hand column and align its label and value consistently with that column’s other fields. Preserve compact spacing between the value and the eye button when a notification is loaded.
3. Apply the shared correction in Create, Change and Display Work Order. Keep the lower Plant field hidden in Change and visible in Create/Display, as currently required.
4. Preserve the existing compact paired controls, field heights, typography, colors, phone layout and all unrelated cards.

## Technical boundaries
- Restrict changes to the Person responsible presentation styles; change markup only if necessary to apply the same alignment to both configured and fallback render paths.
- Do not change QMNUM bindings, stored or loaded values, validation, request builders, SAP payloads, notification navigation, or Display read-only behavior.
- Update the saved design requirement to reflect aligned label columns rather than Notification’s earlier natural-width label exception.

## Verification
- Check the running app in Create, Change and Display with blank and populated Notification values.
- Compare horizontal value positions with the neighboring right-column field wherever it is visible, and check label alignment when Change hides Plant.
- Verify the eye button remains adjacent and opens the same notification; verify Create/Change editing and Display read-only behavior remain unchanged.
- Review desktop and phone layouts in the existing themes, including Glass, without live SAP writes.
- Run the existing Person responsible tests and review the build check after the change.

## Deployment
No database or function changes are needed. Nothing will be deployed to QAS as part of this layout correction.
