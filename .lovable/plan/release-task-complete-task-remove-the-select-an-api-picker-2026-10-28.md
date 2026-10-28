# Release Task / Complete Task: remove the "Select an API" picker

## Problem
Clicking **Release Task** opens a dialog with a "Task Release API" dropdown listing both "Task_Complete" and "Task Release". This happens because the release lookup falls back to any active notification PUT card whose template has no ACTION, so both task cards end up as candidates and the dialog forces the user to choose.

## Change
- **Release Task** button automatically uses the "Task Release" API card; **Complete Task** automatically uses the "Task_Complete" card. No dropdown in the confirmation dialog for task actions — only the existing confirm message and buttons.
- Selection order for each task action:
  1. Active PUT card whose template ACTION matches (`TASK_RELEASE` / `TASK_COMPLETE`).
  2. Otherwise the active PUT card whose name matches the action (e.g. "Task Release" / "Task_Complete" / "Task Complete").
  3. A card belonging to the other task action is never used (Release never picks Task_Complete and vice versa).
- If no matching card exists, the dialog shows a clear error and sends nothing.
- Payloads, CSRF flow, ticked-task handling, SAP message popup and refresh stay exactly as now.
- Notification-level actions (Put in Process, Complete, Postpone, Deletion flags) unchanged.

## Technical details
- `src/lib/sapNotificationReleaseConfig.ts`: in `getNotificationReleaseConfigs`, for `TASK_RELEASE` exclude cards named like task complete, prefer name match `/task[\s_-]*release/i` before generic fallback.
- `src/lib/sapNotificationTaskComplete.ts`: mirror — exclude `/task[\s_-]*release/i`, prefer `/task[\s_-]*complete/i`.
- `src/components/shared/NotificationActionToolbar.tsx`: don't render the API Select in task mode; auto-pick the single resolved card.
- Add tests: with both cards active, Release resolves to "Task Release" and Complete to "Task_Complete".
