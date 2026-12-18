# Remove Reason and Long Text Exists

## Scope
On the Order Confirmation Actual Data screen shown in the reference, remove the Reason field and the Long Text Exists checkbox only. Keep the Confirm. text field visible with its existing value binding.

## Changes
- Remove the Reason row from Confirmation Data.
- Remove only the Long Text Exists checkbox beside Confirm. text.
- Preserve all remaining fields, sections, navigation, and loading/error feedback.
- Keep SAP response parsing, stored values, API requests, payload mappings, and validations unchanged. Do not remove the underlying Reason data.

## Technical details
The two controls are rendered in `src/components/order-confirmation/ActualDataView.tsx`. Make only these presentation changes there; retain `d?.confirmationText` and the shared checkbox renderer used by other indicators. Do not change the separate cancellation Reason input or other confirmation screens.

## Verification
- Check the build result and run relevant Order Confirmation detail/display tests.
- Check Actual Data in the running app: Reason and Long Text Exists are absent; Confirm. text still displays its returned value.
- Confirm the remaining indicators, fields, and Back navigation retain their behavior.
- Review the diff to ensure no API mappings or request logic changed.

## Deployment
Do not publish or deploy to QAS or Production as part of this change.