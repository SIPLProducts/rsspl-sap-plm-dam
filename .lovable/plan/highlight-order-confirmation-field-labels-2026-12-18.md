# Highlight Order Confirmation Field Labels

## Scope
Apply a subtle light background highlight to field labels in the Order Confirmation Actual Data dialog shown in the screenshot.

## Changes
- Use one consistent, soft gray-green label treatment based on the existing theme colors, with readable text and lightly rounded corners.
- Apply it to Order, Oper./Act., System Status, and all visible labels in Confirmation Data and Total Confirmation Data, including checkbox labels.
- Keep the highlight confined to label text areas rather than entire rows or input fields.
- Preserve existing label widths, alignment, font sizes, input sizes, and desktop/mobile layout. Use a small inset that does not expand the label columns.
- Leave section headings, buttons, table headers, input backgrounds, and other screens unchanged.

## Technical details
The labels are rendered in `src/components/order-confirmation/OrderConfirmationActualDataDialog.tsx`: the shared slot renderer supplies ordinary and checkbox labels, and the header summary renders three separate labels. Apply the same locally scoped styling to those labels only, using semantic theme colors rather than changing global label styles.

## Preserve
No changes to field values, disabled/read-only behavior, time pickers, date controls, row navigation, selection, Save, validations, SAP response parsing, API mappings, or request bodies.

## Verification
- Check the latest build result and run relevant Order Confirmation tests.
- Inspect the dialog on desktop and mobile with controlled SAP responses to confirm consistent light highlights, readable labels, and no overlap or clipping.
- Exercise time selection and line navigation to confirm the styling does not obstruct controls.
- Review the diff to confirm it contains only local presentation changes.

## Deployment
Do not publish or deploy to QAS or Production as part of this change.