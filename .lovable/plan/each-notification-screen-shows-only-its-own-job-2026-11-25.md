# Each Notification screen shows only its own job

The sidebar children (Actions / Create / Change / Display) become the only way to move between screens, so duplicate navigation and cross-screen buttons are removed.

## Notification Actions
- Keep: filters, counters, charts, notification table, row selection, Refresh, and the action toolbar (Put in Process/Release, Complete, Postpone, Set/Reset Deletion Flag) with all its confirmations and results.
- Remove: "Create Notification" button, the per-row Change (pencil) and Display (eye) icon buttons, and the notification-number link that jumps to Display.
- Row click only selects the notification for actions (no longer opens Change).

## Notification Create
- Keep: all create fields, Scan QR, Save, Cancel, creation result message.
- Remove: the top Actions/Create/Change/Display tab bar and the "< Notifications" back button.

## Notification Change
- Keep: number entry, all editable fields, Save, Cancel, task-row actions inside the Tasks tab (they edit the notification's tasks).
- Remove: the status action toolbar in the header (Put in Process, Complete, Postpone, Set/Reset Deletion Flag) — these live only on Notification Actions. Also remove tab bar and back button.

## Notification Display
- Keep: number entry and the read-only form.
- Remove: the "Change" button, Scan QR/Save/Cancel (already hidden), tab bar and back button.

## Unchanged
All SAP calls, payloads, validations, Save verification, action confirmations and role rules. Old links still open the same screens. Cancel on Create/Change returns to Notification Actions as today.

## Technical details
- `CreateNotification.tsx`: drop `NotificationModeTabs`, back button, Display "Change" button, and the Edit-mode `NotificationActionToolbar` JSX only (its handlers stay defined, unused). Page title for edit becomes "Change Notification".
- `Notifications.tsx`: drop tabs, Create button, row Edit/Display buttons and number link; row onClick sets `selectedId`.
- `NotificationNumberEntry.tsx`: drop tabs.
- `NotificationModeTabs.tsx` kept for `notificationModePath` helper.
