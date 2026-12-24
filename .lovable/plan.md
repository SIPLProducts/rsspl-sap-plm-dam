# Change Notification: dynamic signed-in user ID

## Goal
Send `CHANGE.ZUSER_ID` from the currently signed-in SAP user, without hardcoding and without changing other Notification functionality.

## Confirmed current behavior
- The supplied screenshot includes a blank `ZUSER_ID` inside the `CHANGE` object.
- The Change builder overlays configured values but does not resolve the signed-in user.
- The edit screen projects the built request onto the Change structure and configured scalar fields.
- Change Notification Save and API Settings Send Request share `callChangeNotification`.
- That helper currently fetches CSRF information before building its Change request.
- The existing SAP session exposes the logged-in user through `getSapSession().user`.

## Changes
1. Resolve and trim the current SAP session user in the Change builder. Add one canonical `ZUSER_ID` inside the Change header, respecting the configured root and removing differently cased duplicates.
2. Override blank, stale, template, live-response, or manually typed user IDs. Never use the connection username, demo role, or another identifier.
3. Retain `ZUSER_ID` through the edit screen's Change projection, including older templates without that key. Keep it out of editable Change fields; API Settings may retain its template entry.
4. Enforce the user in the shared submission helper for both Save and API Settings. Check before the CSRF request; resolve again immediately before the Change write so a session changed during the handshake cannot send a stale ID.
5. If no valid SAP user ID is available, stop sending and show: “Sign in with your SAP account before changing a Notification.”

## Keep unchanged
- Create Notification's completed user mapping, Display/detail reads, F4 lookups, and task/status actions.
- Notification number formatting, other headers, explicit clears, inspection values, all four collections, sort numbers, and item/task links.
- Configured endpoint and method, authentication, existing CSRF/cookie handling, progress indicators, validations, duplicate-submission protection, response messages, readback verification, and existing single-write behavior.
- Saved configurations, QAS data, printing, and deployment. No schema changes are needed.

## Technical details
Keep user resolution and request enforcement isolated to `sapNotificationChange.ts`. Preserve the existing Change wrapper and template overlay contracts. Retain the key in `CHANGE_NOTIFICATION_STRUCTURE` or the equivalent projection boundary, and narrow the edit-screen field exclusion to `ZUSER_ID` only.

## Verification
- Focused tests for trimmed users, blank/stale/mixed-case IDs, older templates, configured wrappers, and unchanged headers/collections.
- Tests proving a missing, blank, malformed, or non-string SAP user blocks the CSRF request and write, without a connection-account fallback.
- Test a user change or logout during the CSRF handshake: send the latest valid user or stop the write.
- Controlled browser checks for Change Notification Save and API Settings Send Request, including the sign-in message and preservation of entered values, without modifying a live SAP notification.
- Run relevant Change and Create regression tests and check the latest compilation result. Live SAP acceptance remains separate and requires an authorized real submission; nothing is published or deployed automatically.
