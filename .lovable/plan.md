# Work Order opened from Notification Actions: Cancel/Close returns there

## What changes
- When you open the Work Order screen with the **Work Order** button (list row or side panel) on Notification Actions, the **Cancel/Close** button now takes you straight back to Notification Actions instead of Work Order Actions.
- Opening the Work Order screen any other way (Work Order Actions, Work Order Create from the menu, Change, Display, the Notification eye button) keeps its current Cancel/Close behaviour.
- Saving a Work Order keeps its current behaviour.

## Technical details
- `src/pages/Notifications.tsx`: `convertToWorkOrder` adds `returnTo: '/notifications'` to the navigation state (prefill unchanged).
- `src/pages/CreateWorkOrder.tsx`: read `returnTo` from `location.state` only when it equals `/notifications`; Cancel (and Display-mode Close) use it, falling back to `/work-orders`. Save-success redirects untouched.
