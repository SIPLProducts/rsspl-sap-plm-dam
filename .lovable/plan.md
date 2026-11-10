# Fix: Task checkboxes stuck while "Checking tasks with SAP…"

## What the screenshot shows
The note under the task buttons reads "Checking tasks with SAP… selection unlocks when it finishes." This means the checkboxes are intentionally locked because the Edit screen's live SAP re-check of notification 110000000636 never finished. The checkbox itself is fine; the lock never releases.

## Root cause (from the code)
When Edit opens, the screen re-reads the notification from SAP to verify the tasks. Checkboxes stay disabled until that read ends. If the SAP read hangs (SAP has returned read-timeouts on this system before) or the screen restarts the check (for example, reopening the same notification), the "checking" state can stay on indefinitely, so the checkboxes never unlock and no message explains it.

Step 1 of the fix confirms which of these happens for 110000000636 (stuck request vs. restarted check) before changing anything.

## Fix
1. Confirm the cause with the preview's network/console logs for the Edit re-check.
2. Make sure the "checking" state always ends: when the SAP read finishes, fails, times out, or is replaced by a newer check, the lock is released correctly. The existing SAP deadline stays unchanged.
3. If the check fails or times out, replace the endless "Checking…" note with the existing red "could not be verified" message and add a small **Retry check** button that runs the same read again.
4. After a successful check, the checkboxes and "Select all" tick and untick normally.

## What stays the same
- Release Task / Complete Task logic, chosen APIs, payloads and the SAP success rules.
- Safety rules: tasks still unlock only after SAP confirms them, and unsaved task edits still block actions.
- No real Release/Complete is sent while testing.

## Technical details
- File: `src/pages/CreateNotification.tsx`, the Edit live-hydration effect (`loadingLiveNotification`, `verifiedEditNumber`, `verifiedTasks`) and the task status note.
- Use a request-sequence ref so only the latest check updates state and always clears `loadingLiveNotification` in `finally`. Add a `retryKey` state to the effect dependencies for Retry.
- Add a test that simulates a failed check and a successful retry, confirming the checkbox becomes enabled and toggles.
