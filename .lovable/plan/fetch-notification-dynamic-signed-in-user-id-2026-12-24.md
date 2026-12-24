# Fetch Notification: dynamic signed-in user ID

## Goal
Send `ZUSER_ID` from the currently signed-in SAP user in Fetch Notification requests, without hardcoding or affecting other Notification functionality.

## Confirmed current behavior
- The detail Fetch API is selected as an active PUT to `*/notification/notification` whose template contains `QMNUM` and no `ACTION`.
- Its builder copies the configured template and updates the notification number, but does not resolve `ZUSER_ID` from the SAP session.
- Notification detail loading and Change save verification use `fetchNotificationDetail`.
- API Settings Send Request currently has no dedicated Notification Fetch branch and uses the generic sender for this request.
- Detail Fetch performs a GET token handshake followed by PUT, tracked as a read so the screen shows Loading rather than Saving.

## Changes
1. Resolve the current SAP session's user ID as a trimmed, nonempty string. Never substitute SAP connection credentials, a demo role or a saved sample ID.
2. Set exactly one top-level `ZUSER_ID` in the Fetch body, replacing blank, stale or differently cased user-ID keys. Preserve all other configured values and the existing notification-number casing and zero-padding behavior.
3. Enforce the user ID at the shared Fetch submission boundary. If no valid SAP user exists, stop before sending and show `Sign in with your SAP account before fetching a Notification.`
4. Resolve the user again after the token handshake, immediately before PUT. A changed session uses the latest valid user; logout stops the detail request.
5. Route API Settings Send Request for the same detail-Fetch contract through the shared Fetch transport. Preserve the typed notification number and other request values, override only the user ID, and retain the raw SAP status, headers and body in the Settings response view.
6. Keep the user ID automatic; do not add an editable Notification form field or modify saved templates.

## Boundaries
- Preserve endpoint selection, configured SAP environment, authentication, middleware transport, CSRF cookies/tokens, timeouts and error handling.
- Preserve response parsing, record-identity checks, Notification form hydration and save verification logic.
- Preserve read progress behavior and cleanup, including reads performed during an active Save.
- Do not change Notification list GETs, technical-object/F4 lookups, status actions, Create/Change writes or fallback list reads.
- No changes to stored configurations, QAS data, schema, printing or deployment.

## Technical approach
- Extend `src/lib/sapNotificationFetch.ts` with isolated user resolution and payload enforcement.
- Expose a shared raw-result Fetch call for API Settings; keep `fetchNotificationDetail` as the existing parsed-detail interface over that transport.
- Reuse the existing endpoint/template selector criteria for Settings detection, excluding action PUTs and Change requests even when they share the SAP address.
- For Settings, apply user enforcement to the supplied JSON body rather than rebuilding it from the saved template.

## Verification
- Unit tests: dynamic user, trimming, stale/case-variant replacement, preserved notification number and other fields, and no template mutation.
- Transport tests: absent, malformed and blank sessions send no request; session changes during the token handshake use the latest user; logout prevents PUT.
- Regression tests: exact Fetch selection, unchanged response parsing, token/cookie propagation and Loading/Save progress cleanup.
- Controlled browser checks: Notification detail load and API Settings both send the current user; Settings overrides a typed stale user; missing users show the sign-in message without a detail request.
- Check compilation and relevant Notification regression tests. Real SAP acceptance requires an authorized live check; nothing is published or deployed automatically.
