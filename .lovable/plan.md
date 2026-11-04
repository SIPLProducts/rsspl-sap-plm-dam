# Reset Deletion Flag: "Multiple APIs are active" error

## Why it happens
This comes from the app, not SAP. Nothing reaches SAP. Before it sends anything, the app looks in API Settings for active Notification PUT APIs whose request body has `ACTION: "RESET_DELETE_FLAG"`. It found more than one for the selected SAP system (SAP ECC 6.0). Usually that means the "Reset deletion Flag for Notification" card was saved twice, or copied and left active. The app refuses to guess which one to use, so it can't send a write to the wrong place.

## Quick fix (no code change)
In API Settings, search for "Reset deletion". Keep one card active and switch the others to Inactive. Then try Reset Deletion Flag again.

## Optional code change (if duplicates are intentional)
Give Reset Deletion Flag the same safeguard Release already has:
- When there's more than one matching active API, show a small dialog listing them by name and address. The user picks one.
- Check the choice again against the current settings before sending.
- Set Deletion Flag, Complete and Postpone get the same treatment.
- The payload (`ACTION`, zero-padded `QMNUM`), the security token step and the rule to show success only when SAP confirms it all stay the same.

## Technical details
- `src/lib/sapNotificationResetDeletionFlag.ts` (and its siblings) throws when `dedicated.length > 1`. The optional change makes the select function accept an `apiId` and adds a list of candidates. It reuses the existing Release chooser dialog in `NotificationActionToolbar.tsx`.
- Add tests: with one candidate, it picks that one automatically. With two, it asks you to choose. With a stale ID, it's rejected.
