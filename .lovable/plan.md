# Separate Notification into Create, Edit and Display

## What you will see
- A strip with three tabs at the top of the Notification screen: **Create**, **Edit** and **Display**.
- **Create**: a blank form, the same as today's Create Notification screen.
- **Edit**: the same as today's Edit screen, with Save, Release/Complete and task/status actions. Without a notification number, it shows a "Notification number" box and an Open button.
- **Display**: the same live SAP data and layout as Edit, but every field is locked. There is no Save, no row Add/Remove and no Release/Complete/status actions. A "Change" button switches to the Edit tab for the same notification.
- **From the list**: clicking a notification opens Edit, as now. Display can be opened by choosing its tab, and a new "View" button on each list row also opens Display.
- **Switching tabs**: with unsaved edits, you are asked to confirm before switching so nothing is lost silently.

## Unchanged
All APIs, request bodies, CSRF, F4 lookups, Enter-to-fetch, edit loading and verification, save guards, task/status actions, popups and permissions. Nothing is hardcoded.

## Technical details
- Routes:
  - `/notifications/create` stays Create.
  - `/notifications/:number` stays Edit.
  - New `/notifications/:number/display` and `/notifications/edit` (empty Edit with the number entry).
- A shared `NotificationModeTabs` component navigates between them and keeps the number and router state.
- `CreateNotification` gets a `mode` of `create`, `edit` or `display`, derived from the route.
  - Display reuses the Edit loading path, so data fetching is identical.
  - Display wraps the form in `<fieldset disabled>` and does not render Save, the action toolbar, task actions or row add/remove.
  - Every write handler returns early when the mode is `display`, as a second guard.
- The list page gets a View button that goes to the display route. The existing row click and edit navigation stay as they are.
- The dirty check uses the existing form-change guard.

## Verification
- New tests:
  - Display shows no Save or actions, its inputs are disabled and no write request is sent.
  - The tabs route to the correct screen.
  - Edit with no number shows the number entry box.
- Run the full test suite, check the build log, and take Playwright screenshots of all three tabs.
