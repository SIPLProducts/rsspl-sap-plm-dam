# Remove the Malfunction Effect tab

## Scope
- Remove the **Malfunction Effect** tab marked in the screenshot from Notification Create and Edit, including its Effect on the System and System Availability content.
- Keep Notification, Malfunction data, Location data, Dates, Items, Tasks, and Activities unchanged, with the same styling and spacing.
- Preserve all underlying configured values, record loading, validation, and request payloads. Do not change APIs, action buttons, or other screens.

## Technical details
- The shared `NotificationWorkspace` currently defines the marked tab and its content. Remove only that tab entry and its corresponding content block.
- Keep field grouping and form state intact so hiding this tab does not remove configured values from requests.
- The form defaults and resets to Notification; retain that behavior.

## Verification
- Update focused tests to confirm the removed tab is absent and all seven remaining tabs still work.
- Check Create and Edit visually, including switching to Malfunction data, Items, Tasks, and Activities.
- Run Notification regression tests and verify that hidden field values remain preserved in configured Create/Change requests and no errors appear.
