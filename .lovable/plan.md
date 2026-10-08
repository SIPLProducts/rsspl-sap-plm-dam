# Connect Notification Task Release

## Scope
Connect the existing **Release Task** control in the Tasks popup to the supplied SAP PUT contract. Use the selected live notification and task numbers; preserve Task Complete, notification actions, tabs, fields, and existing Create/Change/F4 behavior.

## Implementation
1. Add an isolated Task Release transport using the active SAP/API and middleware settings. Prefer a dedicated Notification PUT configuration with `ACTION: TASK_RELEASE`; otherwise use the existing unambiguous generic Notification Change PUT endpoint without using its Change payload builder. Block ambiguous configurations with a clear message; never change saved configurations automatically.
2. Send only the provided top-level contract:
   ```json
   { "ACTION": "TASK_RELEASE", "QMNUM": "<selected notification>", "TASK_SORT_NO": "<selected live task>" }
   ```
   Validate notification/task IDs, zero-pad the notification number to 12 digits, and preserve the selected task number’s formatting. Never use sample IDs, an array position, or a hardcoded host.
3. Connect Release Task through its own callback. Require a selected notification and a task from its live SAP task collection. Show confirmation containing both IDs; block read-only users, changed selection, duplicate submissions, and concurrent task actions.
4. Fetch and validate the CSRF token/session before sending exactly one PUT. Confirm success only when HTTP status is successful, SAP `status` is affirmative, `action` is `TASK_RELEASE`, and both returned notification/task IDs match the selection. Accept leading-zero-equivalent IDs, such as task `1` and `0001`. Never automatically replay an uncertain write.
5. Display SAP’s actual message and complete response, including returned task/status fields. After confirmed success, refresh the Notification table and Tasks popup from SAP. Preserve the confirmed result with a separate warning if refresh fails; never fabricate a released status.

## Technical details
- Add a focused Task Release module and tests alongside the existing Task Complete transport.
- Extend `NotificationActionToolbar` and the Tasks popup handler in `Notifications` while retaining existing selection and pending-request protections.
- Keep Mark Successful unconnected. Do not change API templates, middleware behavior, other modules, or backend data/schema.
- Update architecture rules, task roadmap, and selected-action requirements during implementation.

## Verification
- Test configured endpoint selection, duplicate-configuration blocking, dynamic IDs, CSRF failures, single PUT execution, mismatched SAP results, and timeout behavior without retries.
- Check the selected-notification → Tasks → select task → Release Task → confirm → response → refreshed tasks flow with controlled SAP responses. Cover cancellation, missing/changed selection, read-only access, failed readback, and preservation of Task Complete and record actions.
- Run Notification regression tests and check preview diagnostics.
- Live verification requires reachable SAP and a user-approved notification/task for a release write. The supplied example is a contract example, not permission to modify that SAP record; report controlled verification separately from live verification.