# Notification Change/Display: add Order Type to Technical Object card

## What changes
- A new **Order Type** box appears in the Technical Object card, below Equipment and above Effect, on both the Change and Display Notification screens.
- It shows the value SAP sends in `orderid` from the Notification Fetch reply, filled in automatically when the notification loads (blank when SAP sends blank).
- The box is read-only, so it adds nothing to the Change save request.

Nothing else changes: the other fields, their order, mappings, the Create screen and all SAP requests stay as they are.

## Technical details
- `src/pages/CreateNotification.tsx`: read `orderid` (case-insensitive) from the loaded live SAP record into a display-only value; pass a read-only `orderType` node to the workspace only in Change/Display mode.
- `src/components/shared/NotificationWorkspace.tsx`: render that node in the Technical Object section after `fields.equipment`.
- Not added to the change projection or to the Create overlay.
- Add a small test that a fetched `orderid` value is what the box shows.
