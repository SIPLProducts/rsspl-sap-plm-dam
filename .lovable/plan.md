# Fix: Person Responsible (inspk) and Inspection Date (datan) sent empty on Change Notification

## What we know
- Your screenshot shows both boxes blank on the Change screen, so the typed values may not be staying in the boxes, not only missing from the request.
- The Save code already sends `inspk`/`datan` from the boxes, but only if the typed value is linked to the notification being edited. If that link is lost (for example, the notification number isn't loaded yet when you type, or the screen refreshes from SAP after you type), the boxes reset and SAP gets blanks.
- The cause is not confirmed yet. Step 1 confirms it before anything changes.

## Steps
1. **Reproduce with your template.** Open Change Notification 110000000633 with your CHANGE template, type `TECHNICAL INSPECTOR` and pick 03.12.2026, then record (a) whether the boxes keep the values and (b) the exact request body sent on Save.
2. **Fix the binding** so the boxes hold what you type until Save, even if the notification number loads late or the screen refreshes from SAP. Live SAP values only fill the boxes when you haven't typed anything.
3. **Fix the request** so `inspk` (up to 12 characters) and `datan` (YYYYMMDD) are always taken from the boxes and use the spelling in your template. Template sample values are never sent.
4. **Add checks**: typed values reach the request, a late-loading notification number doesn't lose them, and a screen refresh after typing doesn't overwrite them.

## Not changed
All other fields, items/causes/tasks, validations, CSRF, success checks, and the other API connections.

## Technical details
- Files: `src/pages/CreateNotification.tsx` (inspectionEdits state keyed by `editNotifNumber`, payload block ~line 1069, `completionDates` ~line 1854), `src/components/shared/NotificationWorkspace.tsx` (inputs), `src/lib/sapNotificationChange.ts` (`shapeChangeNotificationPayload` SCREEN_KEYS path).
- Likely fix: key inspection edits by a stable "touched" flag instead of requiring `sameNotificationId(ie.id, editNotifNumber)` at type time, and reset only when a different notification is opened.
