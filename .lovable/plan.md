# Change Notification: send Reported By (qmnam), Person Responsible (inspk) and Inspection Date (datan)

## What changes
When you save a changed notification, SAP receives these three fields from your template, filled from the screen:

| Screen box | Sent to SAP as | Rule |
|---|---|---|
| Reported By | `qmnam` | the value currently typed or picked |
| Person Responsible for Tech. Inspection | `inspk` | typed value, max 12 characters (as today) |
| Date of Technical Inspection | `datan` | YYYYMMDD, blank when empty (as today) |

Each field is sent with the same spelling as in your saved Change template (lowercase in your sample). If a box is left untouched, the current SAP value is sent. All other fields, rows, checks and screens stay as they are.

## Why Reported By is not reaching SAP today
`inspk` and `datan` are already sent. `qmnam` is not on the fixed list of fields SAP receives, and the sample value from your template ("vinayakumar") is cleared out. The app then looks for the field ignoring case, and the cleared template copy can win over the uppercase QMNAM value from the screen. So SAP receives a blank or stale reporter.

## Note on your template
Your pasted template has a trailing comma after the first ITEMS row (`},` before `]`). Please remove it in API Settings, or the template cannot be read.

## Technical details
- `src/lib/sapNotificationChange.ts`:
  - add `qmnam` to `CHANGE_NOTIFICATION_STRUCTURE.header`;
  - when writing `qmnam`/`inspk`/`datan`, use the key spelling from the configured template;
  - when several keys differ only by case, read the last non-blank value, so screen values win over blanked template copies.
- `src/pages/CreateNotification.tsx` Change builder: set `qmnam` explicitly from the Reported By box, the same way `inspk`/`datan` are set. Fall back to live SAP QMNAM when the box was never loaded.
- Tests next to the existing Notification Change tests:
  - typed Reported By "vinayakumar" is sent as `qmnam`;
  - `inspk` is limited to 12 characters;
  - `datan` is sent as YYYYMMDD;
  - no duplicate QMNAM/qmnam keys.
