# Remove the Location data tab

## Scope
- Remove the **Location data** tab marked in the screenshot from Notification Create and Edit, including its Location and Organization section.
- Keep Notification, Malfunction data, Dates, Items, Tasks, and Activities unchanged. Keep the previously removed Malfunction Effect tab hidden.
- Preserve existing styling, spacing, toolbar controls, and all fields shown elsewhere, including Functional Location, Equipment, and Planning Plant on the Notification tab.
- Preserve underlying configured/live field values, record loading, validation, and Create/Change requests; do not change APIs or other screens.

## Technical details
- Remove only the Location data entry and its content block from the shared `NotificationWorkspace`.
- Retain field grouping, form state, and request-building logic so hiding the tab does not discard location or organization values.

## Verification
- Update focused tests to confirm both removed tabs stay absent and the six remaining tabs still work.
- Check Create and Edit visually and confirm edits survive switching tabs.
- Run regression tests and controlled Create/Change checks to verify hidden location values remain in configured requests, with no live SAP writes.
