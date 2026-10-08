# Connect Notification Task Complete

## Scope
- Connect the existing **Complete Task** control in the Notification Tasks popup. Require selection of a live task belonging to that notification; selecting a notification alone is insufficient.
- Confirm the notification number and task number before submitting, then display SAP’s actual response.
- Preserve Notification Complete, Release / Put in Process, Postpone, deletion-flag actions, Create/Change, F4 selectors, and all existing tabs. Task Release and Mark Successful remain unconnected.

## Technical implementation
- Add an isolated Task Complete transport using the active configured Notification PUT endpoint and existing settings/middleware inheritance. Prefer a dedicated template with `ACTION: TASK_COMPLETE`; otherwise follow the existing generic Notification PUT fallback. Block ambiguous configurations without modifying or deactivating any saved APIs.
- Send only the supplied top-level action contract: `ACTION: TASK_COMPLETE`, `QMNUM` from the selected notification (12-digit SAP formatting), and `TASK_SORT_NO` from the selected live task. Preserve the selected task’s value rather than substituting an array index or sample number. Do not use a `CHANGE` wrapper or hardcode the example URL, IDs, messages, or statuses.
- Retain the CSRF GET handshake and cookie/token forwarding before exactly one PUT. Prevent duplicate submissions and never automatically retry an uncertain write.
- Require an affirmative SAP result, matching `TASK_COMPLETE` action, matching notification number, and matching task number before reporting success. Compare numeric IDs ignoring leading zeros so selected task `1` matches returned `0001`. Show SAP errors and unconfirmed outcomes clearly.
- Extend the toolbar with a separate Task Complete callback and capture both selected IDs for confirmation. Block submission if the selection changes, the task no longer belongs to the displayed notification, or access is read-only.
- After confirmed success, refresh the live Notification list and the open Tasks popup from the refreshed notification’s task collection. Preserve the confirmed response if refresh fails, show a separate warning, and do not fabricate task statuses or display stale rows as refreshed results.

## Verification
- Add tests for configuration selection/conflicts, dynamic payloads, task-ID formatting, failed CSRF, rejected/mismatched SAP results, timeouts, and duplicate prevention.
- Verify the complete selection → Tasks popup → task selection → confirmation → PUT → SAP response → refreshed task flow with controlled responses. Verify cancellation sends no write and other record/task actions retain their existing behavior.
- Run Notification regression tests and check preview diagnostics.
- Attempt read-only connectivity checks; real SAP completion requires connectivity and an explicitly approved test notification/task. Clearly distinguish controlled checks from live SAP verification.

## Boundaries
No database migrations, backend resets, permanent deletion, unrelated changes, or automatic changes to existing API configurations.