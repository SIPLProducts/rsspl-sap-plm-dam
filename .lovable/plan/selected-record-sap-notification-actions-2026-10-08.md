# Selected-record SAP Notification actions

## Goal
Allow one live notification to be selected and acted on using existing configured SAP APIs, while preserving every existing list, form, lookup, and save workflow.

## Selection and action controls
- Add a dedicated single-record selection control and selected-row highlight to the Notification table. Preserve existing row-click, notification-number, and Edit navigation; selection must not trigger navigation.
- Show the selected notification number beside a clear toolbar: **Release / Put in Process**, **Complete**, **Postpone**, and **Delete / Set Deletion Flag**, with **Reset Deletion Flag** available separately.
- Notification Release uses the supplied `PUT_IN_PROCESS` action, clearly labelled with that meaning; do not use `TASK_RELEASE` to release the whole notification.
- Disable actions when no live record is selected, the user is read-only, an operation is pending, or the required API is unavailable. Clear selection when filtering/paging hides the record or refreshed SAP data no longer contains it.
- Confirm the action and exact notification number before submission. Delete means setting the SAP deletion flag, never permanent deletion or removing a database record.

## Supplied SAP contracts
- Notification requests: `{ "ACTION": "PUT_IN_PROCESS" | "COMPLETE" | "POSTPONE" | "SET_DELETE_FLAG" | "RESET_DELETE_FLAG", "QMNUM": "<selected SAP notification number>" }`.
- Task requests: `{ "ACTION": "TASK_RELEASE" | "TASK_COMPLETE" | "TASK_SUCCESS", "QMNUM": "<selected SAP notification number>", "TASK_SORT_NO": "<selected live task sort number>" }`.
- Add task-level Release, Complete, and Mark Successful within the selected notification's existing task-data popup, requiring selection of a live task with a SAP sort number. Never infer a task number from the row index or apply task actions to the entire notification.
- All record IDs, task numbers, messages, and statuses come from selected live SAP data and action responses, not supplied sample values.

## API verification and technical details
- First inspect existing active Notification API configurations to identify the action endpoint and HTTP method. The supplied examples confirm payloads and responses but do not specify the URL or method. If configuration does not establish these, request that missing information before connecting writes; do not guess or probe production with state-changing requests.
- Reuse the existing API configuration inheritance, middleware transport, credentials handling, bounded timeouts, and CSRF write handshake.
- Send the supplied top-level action payload through the verified action endpoint. Keep this separate from Create and the existing `CHANGE` payload builder so actions cannot accidentally create a record or overwrite fields.
- Do not mutate saved Create/Change templates or add an assumed `CHANGE` wrapper to action requests. Preserve any additional fields only when the verified action configuration requires them.
- Parse the supplied lowercase response fields, including `status`, `message`, `action`, `notificationNumber`, `notificationStatus`, `systemStatus`, `taskSortNo`, and `taskStatus`. Require affirmative SAP business success; HTTP 200 alone is insufficient. Reject mismatched returned record/task identifiers or actions when present.
- Display SAP's response message and full returned status tokens, then read the record/list back through the existing GET transport. Distinguish confirmed action success from a failed refresh. Do not fabricate status changes or automatically replay uncertain writes.
- Do not invent status-transition rules from these examples. Use verified SAP eligibility information where available; otherwise SAP remains authoritative and rejection messages are shown clearly.

## Functionality protection
- Keep filters, charts, pagination, refresh, dynamic SAP columns, array popups, existing navigation, and new-record highlighting intact.
- Preserve all eight form tabs, F4 selectors, technical-object fetch, QR, validation, Save/Cancel, hidden configured values, casing, and nested row metadata.
- Do not change the existing form toolbar or unrelated modules in this scoped list-action implementation.
- No database migrations, resets, storage/auth changes, permanent deletion, or middleware deployment changes.

## Verification
- Test selection isolation, selection clearing, read-only controls, confirmation/cancellation, pending-state duplicate prevention, and exact outgoing notification/task payloads.
- Cover each supplied response, SAP rejection despite HTTP 200, mismatched IDs/actions, timeouts, and successful action with failed GET refresh.
- Verify existing list navigation, array viewing, filters, charts, pagination, and Create/Change regression tests remain intact.
- Check the selected-record flow in the browser and preview build signals. Use controlled responses for automated checks; run live state-changing checks only on a user-approved test record. Clearly distinguish controlled checks from real SAP verification.