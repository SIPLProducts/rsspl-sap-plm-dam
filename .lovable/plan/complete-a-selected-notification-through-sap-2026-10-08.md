# Complete a selected Notification through SAP

## Goal
Connect the existing **Complete** control to the supplied Notification PUT API, using the selected live notification number. Preserve all other Notification functionality.

## Confirmed current behavior
- The selected-record toolbar includes Complete, but its handler selection only connects Put in Process, Postpone, and Set/Reset Deletion Flag.
- Existing connected actions use isolated transports, confirmation dialogs, a CSRF handshake, SAP result validation, and list refresh.
- The list already supports the Completed (`NOCO`) status.

## Implementation
1. Add a dedicated Complete transport following the existing connected-action pattern. Use the active API Settings and inherited SAP system/middleware values, not a hardcoded host or sample record.
2. Prefer an active Notification PUT configuration whose top-level template action is `COMPLETE`. Otherwise reuse the existing unambiguous generic Notification PUT selection pattern. Block missing or conflicting configurations with a clear message; never borrow another action’s dedicated configuration or modify saved templates.
3. Send exactly the supplied top-level contract:
   ```json
   { "ACTION": "COMPLETE", "QMNUM": "<selected SAP notification number, padded to 12 digits>" }
   ```
   Keep this separate from Create and the `CHANGE` payload builder.
4. Connect Complete only for the selected available notification. Retain read-only, loading, selection-change, and duplicate-submission protections. Confirm completion and the exact selected number before sending.
5. Fetch and validate the SAP CSRF token before one PUT, retaining the matching session cookie. Stop before the write if the handshake fails. Never automatically replay an uncertain write.
6. Require a successful HTTP response, affirmative `status: TRUE`, `action: COMPLETE`, and a matching `notificationNumber`. HTTP 200 alone must not show success.
7. Display SAP’s actual message and complete response, including returned notification/system statuses. Refresh through the existing Notification GET after confirmed completion. Preserve the confirmed result with a separate warning if refresh fails; never fabricate a local status change.

## Functionality protection
- Preserve Put in Process, Postpone, Set/Reset Deletion Flag, and deferred task actions.
- Keep selection, dynamic columns, array dialogs, filters, charts, pagination, refresh, navigation, all eight form tabs, F4 lookups, Create/Change payloads, and validation unchanged.
- No database migrations, auth/storage changes, middleware deployment changes, permanent deletion, or unrelated redesign.

## Technical details
- Add a focused Complete transport and tests; extend the existing toolbar callback and selected-record list handler.
- Record the Complete contract and isolated-action architecture in the project’s existing requirement and architecture records during implementation.

## Verification
- Test dynamic/padded IDs, exact top-level bodies, configuration selection/conflicts, CSRF token/cookie handling, and no writes after failed handshakes.
- Test SAP rejection despite HTTP 200, mismatched action/number, malformed responses, timeouts, and no automatic retries.
- Browser-check selection, confirmation/cancellation, one-write duplicate prevention, actual response display, GET readback, and success with failed refresh using clearly identified controlled responses.
- Run the existing Notification regression tests and check preview build signals.
- Live SAP connectivity is not established by these code reads. Attempt live completion only with reachable SAP and a user-approved test record; the supplied example number is not authorization to change that record. Report controlled checks separately from live verification.