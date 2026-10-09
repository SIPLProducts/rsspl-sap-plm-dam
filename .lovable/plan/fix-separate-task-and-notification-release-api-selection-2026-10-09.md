# Fix separate Task and Notification Release API selection

## Confirmed findings
- Notification Release already calls its own Put in Process handler with `ACTION: PUT_IN_PROCESS` and the selected notification number.
- Task Release already calls its own handler with `ACTION: TASK_RELEASE`, the selected notification number and the selected live task sort number.
- The Task Release selector throws the displayed error when multiple active Notification PUT templates contain `ACTION: TASK_RELEASE`. The screenshot does not identify those saved entries; it does not establish that either button called the other action.

## Changes
1. Keep the two buttons and their handlers separate. Label the record action **Release Notification** with **Put in Process** clarification; retain **Release Task** in the Tasks popup.
2. Resolve eligible configured APIs separately for each action. Task Release must never borrow a Put in Process configuration, and Notification Release must never borrow a Task Release configuration.
3. When one eligible API exists, use it automatically as today. When multiple eligible APIs exist, show an **API selector in that action’s confirmation dialog**, listing safe configuration names and system labels. Require an explicit choice rather than throwing the duplicate error or choosing the first entry. Do not display credentials or change/deactivate saved configurations.
4. Preserve the existing unambiguous generic Notification Change endpoint fallback when no dedicated action API exists, without using its Change payload builder. Scope candidate selection to the selected SAP system and shared configurations; do not silently choose an explicitly different SAP environment. Verify saved candidate metadata during implementation without logging secrets.
5. Confirm the chosen API is still active, eligible for that action and current SAP system at submission. Keep each dialog’s choice isolated and reset it when the action or selection changes.
6. Preserve authorization checks, live record/task selection checks, duplicate-submit protection, CSRF/session validation, one PUT per confirmed submission, actual SAP result display and GET refresh. Unavailable or genuinely ambiguous settings without a user choice must send no write.

## Exact dynamic payloads
- Release Notification: `{ "ACTION": "PUT_IN_PROCESS", "QMNUM": "<selected notification, padded to 12 digits>" }`.
- Release Task: `{ "ACTION": "TASK_RELEASE", "QMNUM": "<selected notification, padded to 12 digits>", "TASK_SORT_NO": "<selected live task sort number>" }`.
- Action tokens are the supplied SAP contract, not sample data. No hardcoded record IDs, task numbers, hosts, credentials or fabricated status values. Never infer task IDs from array positions.

## Technical details
- Extend the two Release configuration selectors to expose eligible candidates and validate explicit selections; retain isolated transports and response validation.
- Add optional action-specific API selection to the existing confirmation toolbar and wire only the two Release callbacks in Notifications.
- Do not modify global API-selection behavior for other callers, Create/Change templates, middleware, database, authentication or unrelated actions.
- Document the selection rule and update the task roadmap during implementation.

## Verification
- Test that both dedicated APIs can be active together without cross-selection; duplicate Task Release entries require a choice rather than an arbitrary write.
- Cover separate endpoints, shared endpoint/different actions, current-system/shared settings, inactive and other-system entries, stale choices, cancellation, missing selections and invalid task IDs.
- Verify selected notification → Release Notification and selected notification → Tasks → Release Task through the UI with controlled responses; inspect each actual PUT body and selected endpoint, check one write only, matching SAP result validation and refreshed readback.
- Run Notification regressions and check preview diagnostics. Preserve Task Complete and all existing tabs, fields, F4, list and save flows.
- Live SAP execution requires reachable SAP and an approved test record/task. Report controlled verification separately; never release a production record merely to test.
