# Edit Notification: same action buttons as the Notifications list

## What the user will see
The Edit Notification top bar shows the same five buttons as the Notifications list: **Release Notification, Complete, Postpone, Set Deletion Flag, Reset Deletion Flag**. Today it only has Release and Complete.

- Each button uses the same API card as on the list, with the same confirmation dialog, payload and SAP message popup.
- It acts on the notification that is open. Release keeps its current API choice step.
- The rules that apply to Release and Complete today apply to all five. The buttons are disabled while there are unsaved changes, while the screen is loading, while saving, or while a task action is running. Only one action can run at a time.
- After SAP confirms, the open notification reloads from SAP, as Release and Complete already do. If the reload fails, a separate warning is shown.
- In Edit, the "SAP actions — not connected" menu is removed so the same actions don't appear twice. Create and Display keep their top bar as it is.

## Unchanged
Save, field editing, Task Release/Complete, the Notifications list, Display, Create, and every API payload and API card.

## Technical details
- `CreateNotification.tsx`:
  - Widen `runNotificationAction` to handle `'postpone' | 'setDeletion' | 'resetDeletion'`. Use the existing `selectNotificationPostponeConfig`, `selectNotificationDeletionFlagConfig` and `selectNotificationResetDeletionFlagConfig` selectors, with the matching `call*` functions already used by `Notifications.tsx`.
  - Keep the same guards, lock and live re-hydration.
  - Pass `actionKeys={['PUT_IN_PROCESS','COMPLETE','POSTPONE','SET_DELETE_FLAG','RESET_DELETE_FLAG']}` plus the `onPostpone`, `onSetDeletionFlag` and `onResetDeletionFlag` handlers to the existing `NotificationActionToolbar`.
  - Render the "not connected" dropdown only when not in Edit mode.
- Tests: an Edit toolbar test asserting the five actions render and that the new handlers call the matching config selector with the open notification number.
