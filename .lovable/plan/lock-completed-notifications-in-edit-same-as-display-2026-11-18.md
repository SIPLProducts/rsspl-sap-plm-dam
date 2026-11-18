# Lock Completed notifications in Edit, same as Display

## What changes
- A notification counts as Completed when its SAP status (the "Notific. Status" shown in the header, e.g. `ORAS, NOCO`) contains `NOCO` or the word "Completed".
- Display: unchanged. It is already fully read-only.
- Edit, when Completed:
  - Every box, picker, dropdown, table cell and Add/Remove button on all tabs (General, Malfunction, Items, Causes, Tasks, Activities) is disabled, using the same lock Display uses.
  - Save and Scan QR are hidden, as in Display.
  - The status action bar (Release, Complete, Postpone, Set/Reset Deletion Flag) stays as it is today.
  - A short note under the title says "This notification is completed in SAP and can't be changed."
  - Tab switching still works, so you can still view every section.
- Not Completed: Edit works exactly as now. Create is never affected.

## Not changed
Save payloads, API selection, status actions, validations and the readback flow.

## Technical details
- `src/pages/CreateNotification.tsx`:
  - Add `isNotificationCompleted(status)` in `src/lib/notificationCompletedLock.ts`: token match on `NOCO` or "completed", case-insensitive.
  - `const isLocked = isDisplayMode || (isEditMode && isNotificationCompleted(headerValues.status))`. Compute `headerValues` before the lock effect.
  - Use `isLocked` in the existing `displayRegion` MutationObserver lock, in the `revisionEditable` prop and in the `!isDisplayMode &&` guard on the Save/Scan QR block. Inline `disabled={isDisplayMode}` props stay; the region lock covers them.
  - Background Display-only skips (downtime and priority auto-fetch) also use `isLocked`, so a locked screen never rewrites values.
  - `handleSave` returns early when `isLocked`, as a safeguard.
- Test `src/test/notificationCompletedLock.test.ts`: `ORAS, NOCO` returns true, `OSNO` and `ORAS` return false, and "Completed" returns true.
