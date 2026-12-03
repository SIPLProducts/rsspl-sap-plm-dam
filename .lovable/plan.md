# Notification Change: send Technical Inspection fields to SAP

## What changes
In the Notification **Change** screen, Dates tab, the two fields that are currently read-only become editable and are sent to SAP on Save:

- **Person Responsible for Tech. Inspection** (INSPK) — text box, max 12 characters (typing beyond 12 is blocked).
- **Date of Technical Inspection** (DATAN) — date picker, sent as YYYYMMDD (e.g. 20261203).

Both are pre-filled from SAP's reply (as today). Display stays read-only; Create is unchanged (no Dates tab there).

## Request payload
Inside the existing `CHANGE` object, added next to the current header keys, exactly as in your sample:

```text
"inspk": "TECHNICAL INSPECTOR",
"datan": "20261203",
```

All existing keys (QMNUM, EQUNR, ... ITEMS, CAUSE, TASK, ACTIVITY), their order and values stay unchanged. If the configured Change template already contains INSPK/DATAN in another letter case, that key name is reused instead of adding a duplicate.

## Technical details
- `src/lib/sapNotificationChange.ts`: add `inspk`, `datan` to `CHANGE_NOTIFICATION_STRUCTURE.header` (projection stays case-insensitive).
- `src/components/shared/NotificationWorkspace.tsx`: render the two fields as inputs in edit mode (`maxLength={12}` for INSPK, date input for DATAN) with change callbacks; read-only in display mode.
- `src/pages/CreateNotification.tsx`: keep the values in form state seeded from the live row, mark touched on edit, and overlay into the Change body (date → YYYYMMDD, blank stays blank).
- Test: Change payload contains `inspk`/`datan` with sample values, INSPK truncated/limited to 12, existing keys untouched.
