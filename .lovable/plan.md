# Hide two fields in the Order Confirmation popup

## Change
- Remove **Accounting Indicator** (called Account Indicator in the request) and **Reason** from the Actual Data popup shown in the screenshot.
- Keep every other field, both confirmation sections, line navigation and Close unchanged; let the remaining fields fill the available layout.

## Preserve
- Retain the underlying values, API keys, aliases, response bindings, save payloads, validations and business logic.
- Do not change the Order Confirmation table or the separate Display Actual Data view.

## Technical approach
- In `OrderConfirmationActualDataDialog.tsx`, filter out the confirmation slots with IDs `acct` and `reason` before rendering.
- Leave the shared `orderConfirmationDetailLayout.ts` slot definitions and all request builders untouched.

## Verification
- Run the relevant existing Order Confirmation tests.
- Open the popup with a representative reply containing both fields and confirm they are hidden while the other controls and line navigation still work.
- Check that hiding the controls does not remove their underlying values from the existing save flow.
