# Rename "Release Notification" button to "Put in Process"

## Change
- In the Notification Actions toolbar, the button currently labeled "Release Notification" will read "Put in Process".
- Its confirmation popup button uses the same label, so it will also read "Put in Process".

## Unchanged
- The action itself (PUT_IN_PROCESS), what is sent to SAP, enable/disable rules, confirmations and messages.

## Technical details
- `src/components/shared/NotificationActionToolbar.tsx`: label `'Release Notification'` -> `'Put in Process'` for the PUT_IN_PROCESS entry.
- Update button-name lookups in `NotificationActionToolbar.test.tsx`, `NotificationReleaseApiChoice.test.tsx`, `NotificationEditStatusActions.test.tsx` and run them.
