# Notification Type: fixed list R1–R6 instead of SAP lookup

## What changes
- The Notification Type (QMART) picker on Notification Create shows only these six options. It no longer asks SAP for the list.
  - R1 – Corrective Notification
  - R2 – Breakdown Notification
  - R3 – Preventive Notification
  - R4 – Calibration Notification
  - R5 – Planned Shutdown Notification
  - R6 – Condition Based Notification
- Searching by code or text still works, and choosing an option fills QMART with the code (for example R2) exactly as today.
- On Change and Display, the description next to the type comes from this list. A type SAP returns that isn't in the list is still shown as-is.
- All other lookups (units, plants, equipment, damage and so on) and the notification create/change requests are unchanged.

## Technical details
- New `src/lib/notificationTypes.ts`: `NOTIFICATION_TYPE_OPTIONS: SapF4Option[]` with the six values.
- `src/pages/CreateNotification.tsx`: initialise `notifTypeOptions` from that list. `loadNotifTypeOptions` stops calling `fetchFunctionalLocationF4Options('qmart')` and only resets to the static list, so there is no loading state or error.
- Small test that the list has exactly R1–R6 with these texts.
