# Move Notification Quick Actions into the action card

## Current behavior
- The screenshot identifies the **Notification Actions** screen in `src/pages/Notifications.tsx`.
- Each table row currently has a **Quick Actions** column containing Display, Change, Work Order and More controls.
- The existing action card above the table contains the selected-notification status actions. The More control opens the existing notification details side panel.

## Changes
1. Move the Display, Change and Work Order controls out of the table’s Quick Actions column and into the existing selected-notification action card.
2. Present them as a compact, clearly labeled **Quick Actions** group within that card, aligned with the selected-notification details and existing status-action buttons. Keep the More control available for opening the notification details side panel.
3. Remove the now-empty Quick Actions table column and adjust table column counts and empty/loading/error row spans accordingly.
4. Keep row selection behavior: the card’s quick actions operate on the currently selected notification, and changing the selection updates the available actions to that record.
5. Reuse the existing Display and Change navigation, Work Order conversion, More/details-panel behavior, permission checks, disabled states and Work Order-already-created handling.
6. Leave the shared `NotificationActionToolbar` behavior, status actions, confirmation dialogs, SAP requests, payloads, refresh handling and all other screens unchanged.

## Verification
- Add focused screen checks showing that the table no longer has a Quick Actions column and that the action card contains Display, Change, Work Order and More for the selected notification.
- Verify selecting a different notification updates the quick-action target, and that role permissions still hide unauthorized Change or Work Order actions.
- Verify Display and Change open the same routes, Work Order uses the same pre-filled conversion flow, and More opens the same details panel.
- Check alignment and wrapping at desktop and the current 889px preview width, including Light, Dark and Glass themes.
- Run the focused Notification tests and review the build result. No live SAP writes or QAS deployment are included.

## Technical details
- Scope the layout change to `src/pages/Notifications.tsx`, with screen-local styling only if needed.
- Keep all existing handlers and record identifiers; do not add or alter API configuration selection, request construction or response handling.
