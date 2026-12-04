# Complete popup (UI only)

When the user clicks **Complete** on the Notification Actions screen, show a popup styled after the SAP "Complete" dialog.

## Popup contents
- Title: "Complete" (with icon), close (X) button.
- **Reference date** — date field, prefilled with today (DD.MM.YYYY display), with a calendar picker.
- **Reference time** — time field, prefilled with the current time (HH:MM:SS).
- Footer buttons: green tick (Confirm), "Usage list", red X (Cancel).

## Behavior
- Cancel / X closes the popup; nothing is sent.
- Confirm runs the existing Complete action exactly as today (same SAP request, same success/failure messages). The date and time are not sent yet.
- "Usage list" is a placeholder button (shows no action / disabled tooltip "Coming soon") until details are provided.
- Existing selection checks and permissions stay unchanged.

## Technical details
- Isolated new component `src/components/shared/NotificationCompleteDialog.tsx` (shadcn Dialog, design tokens).
- `NotificationActionToolbar.tsx`: Complete button opens this dialog; its confirm calls the current `onComplete` path unchanged. No changes to `sapNotificationComplete.ts` payload.
