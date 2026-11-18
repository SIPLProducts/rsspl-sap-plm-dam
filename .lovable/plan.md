# Notification Number opens Display

## What changes
On the Notifications list, clicking a **Notification Number** (e.g. 160000001260) opens that notification's **Display** screen instead of Edit. It works for every role, like the existing eye (Display) button.

## What stays the same
- The pencil (Edit) button in each row still opens Edit.
- Clicking elsewhere on the row, the select circle, the action bar and all other list features work as now.

## Technical details
- `src/pages/Notifications.tsx`: the Notification Number button's `onClick` navigates to `/notifications/${displayNum}/display` with the same `state: { notification: n }`, dropping the read-only guard (matching the eye button). No other changes.
