# Notification Task F4 Integration

Add live SAP group/code lookup to the Tasks rows on Notification Create and Change, the same way it works for Causes.

## Behavior
- When a Notification Type (QMART) is entered, the screen calls the configured Notification POST API with `ACTION: FETCH`, `FETCH_TYPE: F4`, `FIELD: TASK`, and `QMART`. The URL comes from your API settings and is never hardcoded.
- Task Code Group becomes a dropdown filled from the response `groups`. For example: `$$OSS001 — To Be Sent: &`.
- Task Code becomes a dropdown with the codes for the selected group.
- Choosing a code fills TASK_CODE_TEXT with the live `codeText`.
- Changing the group clears a code and text that no longer match.
- Values already saved in SAP stay visible, even when the lookup doesn't return them.
- The screen shows loading, an error message with a Retry button, and an empty state. Entered rows are never erased.
- These stay unchanged: Task Sort Number, TASK_STATUS, Task Text, Add Task/delete, the Cause lookup, and the Create and Change payloads.

## Technical details
- In `src/lib/sapNotificationCauseF4.ts`:
  - Add a `field` parameter to the payload builder, fetcher, and normalizer. Keep the current Cause exports as wrappers so nothing changes for Causes.
  - Make the default target fields depend on the field: `{FIELD}_CODEGRP`, `{FIELD}_CODE`, and `{FIELD}_CODE_TEXT`. Use the response `targetFields` when it is present.
  - Pick the configuration in this order:
    1. A config whose name contains notification, task, and f4
    2. A template that contains FETCH_TYPE and TASK
    3. The current fallback, which is Create Notification or the endpoint path
- In `CreateNotification.tsx`, turn the cause lookup state and handlers into a per-section version for CAUSE and TASK. Each section gets its own cache per QMART. Render the TASK group and code columns as dropdowns using the same component pattern.
- Tests:
  - The TASK payload overlay
  - Normalizing the uploaded TASK response, including the `$$` codes and dedup
  - The TASK target-field defaults
- Browser check with the M1 TASK response on Create.
