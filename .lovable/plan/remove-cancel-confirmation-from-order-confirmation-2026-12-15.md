# Remove Cancel Confirmation from Order Confirmation

## Changes
- Remove the **Cancel Confirmation** button from the Order Confirmation screen shown in the screenshot.
- Comment out this screen’s associated cancellation handler, including its `MASS_CANCEL` API call, so it cannot execute. Remove its now-unused confirmation popup, state, and imports from active code.
- Keep **Save**, the normal **Cancel** navigation button, Fetch, Change order, individual selection, Select All, editable records, and Actual Data unchanged.
- Leave the separate **Cancel PM Order Confirmation** screen and its cancellation integrations untouched. Do not delete or alter saved API configurations or shared cancellation helpers.

## Technical scope
The inspected Order Confirmation page has a dedicated cancellation handler that calls the configured `MASS_CANCEL` POST through the shared SAP transport. Disable only that page-local path; preserve the existing `MASS_CREATE` Save path and all shared transport, payload mappings, CSRF, and response validation.

## Verification
- Run the existing Order Confirmation selection and Save tests, plus related cancellation tests to check that the separate screen remains unaffected.
- Add a focused behavioral regression check that selecting records and saving sends only the existing confirmation request and never a cancellation request.
- Check the loaded screen in the browser: Cancel Confirmation is absent; Save, normal Cancel, selection, Select All, and Actual Data remain usable. Use controlled SAP replies without performing a live SAP write.
- Check the latest build diagnostics before completion.