# Cancel returns to the previous screen (Notification and Work Order)

## What changes
- The **Cancel** button on Notification Create/Change and Work Order Create/Change goes back to the screen the user opened it from (for example a Work Order opened from a Notification goes back to that Notification, and one opened from the Work Order list goes back to the list), with that screen's filters/position as the browser kept them.
- If there is no previous screen inside the app (page opened directly from a link or after a refresh), Cancel falls back to today's behaviour: Notification list, or Work Order list (or Notification list when it came from there).

## Not changed
- Save, Close on Display, the Change button, the QR dialog Cancel, SAP Cancel Business Completion, success redirects after Save, all SAP requests, mappings and checks.

## Technical details
- Add a small helper `goBackOr(navigate, location, fallback)`: if `location.key !== 'default'` (React Router has an in-app history entry) call `navigate(-1)`, else `navigate(fallback)`.
- `CreateNotification.tsx` line ~1852: Cancel onClick uses `goBackOr(..., '/notifications')`.
- `CreateWorkOrder.tsx` line ~1239: Cancel onClick uses `goBackOr(..., closeTarget)`.
