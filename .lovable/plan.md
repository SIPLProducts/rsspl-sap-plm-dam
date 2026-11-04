# Rename Notification "Reference Object" card to "Technical Object"

- In the Notification screen (Create, Edit, Display), change the card title "Reference Object" to "Technical Object".
- Nothing else changes: same fields, layout, SAP payloads and checks.

## Technical details
- `src/components/shared/NotificationWorkspace.tsx` line 81: Section title text only.
- Update `src/test/NotificationWorkspace.test.tsx` expectations that reference "Reference Object", then run it.
- Work Order files are not touched.
