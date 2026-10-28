# Fix Task Status display in Edit and Display Notification

## What is happening
- The Tasks table builds its columns from the active Change/Create Notification configuration, which has a `TASK_STATUS` column.
- Each cell reads the value from the live SAP task row by matching the same key (ignoring case and underscores).
- The Task Status box comes up empty, while the other task fields fill in. That suggests SAP sends the status under a different name, such as a status text field (`STTXT`, `TXT04`, `STATUS`, `TASK_STAT` or similar), or inside a nested object. This is not confirmed yet, because the middleware tunnel is offline and I couldn't read a live response.
- The column headings "TASK_CODE_TEXT" and "TASK_STATUS" also show raw SAP names because they have no friendly labels.

## Steps
1. **Confirm the cause.** When the middleware is online, read the live notification response for 130000000002 to find the exact key and format SAP uses for task status. If the live call isn't possible, I'll ask you for a sample response.
2. **Read-only status fallback (display only).** Add a small helper that finds a task's status value. It looks for `TASK_STATUS` first. If that key is missing or blank, it tries the confirmed SAP status key, plus a short list of known status aliases. It only applies to the Task Status cell in Edit and Display.
   - The value is shown, but it is never written into the task row. Save, Task Release/Complete, verified-task checks and "unsaved changes" detection all behave exactly as they do now.
   - Task Status stays read-only, as SAP manages it.
3. **Friendly headings.** Rename the two headings to "Task Code Text" and "Task Status". This only changes the labels.
4. **Tests.** Add a test showing the status appears from the SAP alias, and that the outgoing Change request stays exactly as it was.

## Unchanged
API settings, request bodies, Task Release/Complete, the other notification actions, and the Create screen.
