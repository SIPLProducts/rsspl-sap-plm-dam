# Remove the Dates tab from Notifications

## Scope
- Remove the **Dates** tab marked in the supplied image from Notification Create/Edit, including its Notification Date and Required Start / End content.
- Keep **Notification, Malfunction data, Items, Tasks, and Activities** unchanged. Previously removed tabs remain hidden.
- Preserve existing styling, spacing, toolbar controls, and fields displayed elsewhere, including Required Start and Required End on the Notification tab.
- Retain all underlying configured/live date and time values, record loading, validation, and Create/Change request behavior. Do not change APIs or other screens.

## Technical details
- Remove only the Dates entry and its corresponding content block from `NotificationWorkspace.tsx`; keep field state, mappings, and request construction intact.
- Update the workspace tests to expect five tabs, verify Dates content is absent, and confirm remaining tabs and shared fields retain their values.

## Verification
- Run the relevant Notification regression tests.
- Check Create and Edit with controlled responses: Dates is absent, remaining tabs work, and configured date/time values are preserved in requests without live SAP writes.
- Check that the existing layout and action controls remain unchanged.