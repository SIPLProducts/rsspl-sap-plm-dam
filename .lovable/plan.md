# Send Reference date/time with Complete

The Complete request will now include the date and time chosen in the popup:

```text
{ "ACTION": "COMPLETE", "QMNUM": "110000000723", "REFDATE": "20261203", "REFTIME": "124902" }
```

## What changes
- The popup's Reference date and Reference time are sent as `REFDATE` (YYYYMMDD) and `REFTIME` (HHMMSS).
- `ACTION` and `QMNUM` (12-digit padding) stay exactly as today, as do the validations, the token step, success checks, messages and table refresh.
- The Complete button on the Notification Edit screen (which has no popup fields) sends the current date/time so it still works the same way.
- Confirm is blocked when the date or time box is empty or invalid. Nothing is sent then.

## Technical details
- `NotificationCompleteReferenceFields` becomes controlled (value + onChange), with its state held in `NotificationActionToolbar`. The toolbar resets it to now each time the popup opens.
- The `onComplete(number, apiId, reference?)` signature gains an optional `{ refDate, refTime }`. `Notifications.tsx` passes it to `callCompleteNotification`.
- `buildNotificationCompletePayload(number, reference?)` adds `REFDATE`/`REFTIME`, defaulting to the current local date/time. It rejects malformed values.
- Update `sapNotificationComplete.test.ts`: assert the exact payload shape with the given values, and that a bad date/time is rejected.
