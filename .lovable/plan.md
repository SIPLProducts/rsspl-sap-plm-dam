# Dynamic user ID in Create Work Order

## Goal
Include `ZUSER_ID` in every Create Work Order request, using the currently signed-in SAP user's ID rather than a hardcoded value or saved template sample.

## Confirmed current behavior
- SAP login saves the returned `USER` as `SapSession.user`; `getSapSession()` reads that session.
- The Create Work Order builder overlays screen values onto the configured request template but does not currently set `ZUSER_ID` dynamically.
- The Create screen and API Settings Create test both call `callCreateWorkOrder`, which normalizes the request before sending it.
- Demo login clears the SAP session, so it has no signed-in SAP user ID.

## Changes
1. Resolve the current SAP session's user ID when submitting Create Work Order, trimming surrounding whitespace without changing the ID itself.
2. Add `ZUSER_ID` at the Work Order header level, alongside fields such as `AUART` and `KTEXT`. Honor the configured body wrapper where applicable.
3. Override any old `ZUSER_ID` value in a template or draft with the current session's user ID. Do not add an editable user-ID box.
4. Enforce the same dynamic value at the shared Create submission boundary so API Settings Create tests cannot send a stale template user ID.
5. If no SAP user ID is available, stop the Create request and ask the user to sign in with their SAP account. Do not substitute the SAP connection username, a demo role, or an unrelated account identifier.

## Boundaries
Keep Change Work Order, other API payload fields, existing form validations, endpoint selection, authentication, CSRF handling, response interpretation, and printing unchanged. Do not modify stored API configurations or QAS data.

## Verification
- Add focused tests for different signed-in users, a changed session before submission, missing/invalid sessions, and stale template IDs.
- Cover both plain and wrapped request headers and confirm existing Operations, Components, and Services values are preserved.
- Check Create submission and the API Settings Create test in the browser using intercepted responses only; confirm the captured request contains the current user's `ZUSER_ID` and that missing-session submission sends no Create request.
- Run focused regression tests and check the latest build result. Live SAP acceptance and QAS deployment remain separate from these checks.

## Technical details
Use the existing `getSapSession()` helper in `src/lib/sapLogin.ts`. Keep user-ID injection isolated to the Create Work Order builder/submission helpers in `src/lib/sapWorkOrderCreate.ts`, with minimal screen changes only for readable missing-session feedback. Preserve configured request-root placement when applying normalization and user-ID injection.
