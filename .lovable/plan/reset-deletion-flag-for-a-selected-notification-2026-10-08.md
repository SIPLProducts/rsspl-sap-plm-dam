# Reset Deletion Flag for a selected Notification

## Goal
Connect the existing **Reset Deletion Flag** control to the supplied SAP PUT contract, using the selected live notification number without altering other Notification functionality.

## Selected-record experience
- Enable reset submission only for a selected live notification and a writable user; block it while loading or an action is pending.
- Require confirmation showing the exact selected notification number and description. Explain that this clears SAP’s deletion flag, not deletes or recreates the record.
- Prevent duplicate submission and reject a changed selection after confirmation opens.
- Show SAP’s actual message and complete response, including all returned status fields. Never substitute the example notification number, message, or statuses.
- After confirmed success, refresh the existing Notification GET list. If refresh fails, preserve the confirmed reset result and display a separate refresh warning.

## Technical details
- Add an isolated Reset Deletion Flag transport following the existing Set Deletion Flag flow; do not reuse Create/Change builders or modify their templates.
- Resolve the host, SAP client, credentials, middleware, and timeout through active API Settings. Prefer an explicit active Notification PUT configuration with top-level `ACTION: RESET_DELETE_FLAG`; otherwise use an unambiguous generic Notification PUT configuration for the supplied endpoint. Reject missing or ambiguous settings and never borrow another action’s dedicated endpoint.
- Send only `{ "ACTION": "RESET_DELETE_FLAG", "QMNUM": "<selected live notification number>" }`, retaining the existing 12-digit notification-number convention. The action token is a contract constant; the supplied host and example record number are not hardcoded.
- Fetch and validate the CSRF token through the existing transport, carrying returned session cookies into one PUT. Do not write after a failed handshake or automatically replay uncertain writes.
- Require HTTP success, affirmative SAP `status`, returned action `RESET_DELETE_FLAG`, and a matching `notificationNumber`. HTTP 200 alone is not success.
- Connect a reset-specific handler in the existing toolbar and use reset-specific confirmation and response labels without changing Postpone or Set Deletion Flag behavior.
- Keep SAP authoritative for eligibility and status transitions; do not infer permission from the example `ATCO, NOPR` statuses.
- Update the action architecture rule, requirement memory, and roadmap during implementation to include this newly authorized action.

## Protection of existing functionality
- Preserve Postpone, Set Deletion Flag, selection clearing, filtering, charts, pagination, dynamic response columns, array dialogs, and edit navigation.
- Preserve all Create/Change tabs, F4 selectors, validations, configured values, casing, nested metadata, and payload contracts.
- Leave Release, Complete, and task actions unconnected.
- No database, authentication, storage, middleware deployment, permanent-deletion, or unrelated module changes.

## Verification
- Test dynamic selected IDs, exact top-level payloads, configuration isolation/ambiguity, failed CSRF handshakes, SAP rejection, mismatched IDs/actions, malformed responses, timeouts, duplicate prevention, cancellation, and read-only controls.
- Browser-check selection → confirmation → one PUT → actual response display → GET readback with controlled responses, including successful reset followed by failed refresh.
- Run Notification action and Create/Change regression tests and check preview build signals.
- Clearly distinguish controlled checks from live SAP verification. A live state-changing check requires working connectivity and a user-approved test record; the supplied example ID will not be treated as test authorization.
