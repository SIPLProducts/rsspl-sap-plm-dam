# Set deletion flag for a selected Notification

## Goal
Connect the existing selected-record Delete action to SAP’s **Set Deletion Flag** PUT request. This flags the notification in SAP; it never permanently deletes a record.

## User experience
- Keep existing record selection and clearly label this action **Set Deletion Flag**.
- Require a selected live SAP notification and confirmation showing its exact number and description.
- Disable submission without selection, for read-only users, while loading, or while an action is pending. Prevent duplicate submissions and reject selection changes after confirmation opens.
- Show SAP’s actual message and full response, including all returned status tokens. Do not fabricate field values or status changes.
- After confirmed success, refresh through the existing Notification GET. If refresh fails, retain the confirmed action result and separately explain that the table could not be refreshed.

## Technical details
- Add an isolated deletion-flag transport alongside the existing Postpone transport, without using or modifying Create/Change payload builders.
- Resolve the URL, SAP client, credentials, middleware, and timeout from active API Settings. Prefer an explicit active `SET_DELETE_FLAG` Notification PUT configuration; otherwise use an unambiguous existing Notification PUT endpoint matching the supplied contract. Reject ambiguous or missing configuration rather than choosing another action’s dedicated API.
- Send only the supplied top-level contract: `{ "ACTION": "SET_DELETE_FLAG", "QMNUM": "<selected live notification number>" }`, preserving the existing 12-digit SAP number convention. The action token is a required contract constant; the host and record number are never hardcoded.
- Fetch and validate the CSRF token and matching session before sending one PUT. Do not write if the handshake fails, and never automatically replay uncertain writes.
- Require a successful HTTP response, affirmative SAP `status`, returned action `SET_DELETE_FLAG`, and matching `notificationNumber`. Preserve the live message and complete response; HTTP 200 alone does not prove success.
- Retain complete SAP statuses such as `ATCO, NOCO, DLFL` in response display and existing dynamic table fields without changing current filter/chart status normalization.
- Update the selected-action architecture rule and roadmap to record this connection while retaining other deferred actions.

## Protection of existing functionality
- Preserve Postpone, selection clearing, pagination, filtering, charts, dynamic columns, array dialogs, and edit navigation.
- Leave Release, Complete, Reset Deletion Flag, and task actions unconnected. Preserve all Create/Change tabs, F4 lookups, validation, and configured templates.
- No database, authentication, storage, middleware deployment, or permanent-deletion changes.

## Verification
- Test exact selected-ID payloads, configuration ambiguity, CSRF failure, SAP rejection, mismatched IDs/actions, timeout handling, duplicate prevention, confirmation cancellation, and read-only controls.
- Browser-check selection → confirmation → single PUT → SAP response → GET readback using controlled responses, including successful flagging with failed refresh.
- Run Notification regression tests and check preview build errors. Distinguish controlled checks from live SAP verification; perform a live state-changing test only on a user-approved test record with working connectivity.