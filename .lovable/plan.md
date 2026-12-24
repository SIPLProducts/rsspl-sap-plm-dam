# Dynamic user ID in Change Work Order

## Goal
Send `ZUSER_ID` from the currently logged-in SAP user in every Change Work Order request, without hardcoding or changing other Work Order behavior.

## Confirmed current behavior
- Create Work Order already resolves `getSapSession().user` and overrides the user ID at submission time.
- Change Work Order currently clones and submits its payload without enforcing the logged-in user ID.
- Both the Change screen and API Settings Send Request use `callChangeWorkOrder`.
- Change supports the current header-and-arrays shape and older object/array shapes, including a configured body root.

## Changes
1. Resolve the current SAP session user dynamically and trim whitespace.
2. Add `ZUSER_ID` to the Change header. Preserve the configured wrapper and existing object/array shape; for legacy row arrays, place it on each Change row, not in Operations, Components or Services.
3. Apply the value in the builder, then enforce it again immediately before submission so a changed session or stale template/draft/test value cannot send the wrong user ID. Ensure there is only one user-ID key, using `ZUSER_ID`.
4. Keep this automatically supplied field out of editable Work Order form fields. API Settings may retain its template entry, but the actual request always uses the logged-in SAP user.
5. If no valid SAP user ID is available, block the Change write with a clear SAP sign-in message, matching the existing Create policy. Never substitute the SAP connection account or demo role.

## Boundaries
- Preserve all other header values, explicit clears, row actions and Services mappings, including `TAX_TARIF` and `SRV_LINE`.
- Leave endpoint selection, PUT transport, authentication, CSRF, response messages, readback verification, and retries unchanged.
- Do not change Create Work Order behavior, saved API configurations, QAS data, printing or other actions sharing the SAP address.

## Technical details
- Limit implementation to the Change builder/submission helper in `src/lib/sapWorkOrderChange.ts`, the Work Order field filtering if needed, and focused tests.
- Use the existing SAP session source in `src/lib/sapLogin.ts` rather than introducing another identity source.
- Normalize only the user-ID key at the correct payload level; do not rebuild or flatten the rest of the request.

## Verification
- Test plain headers, legacy arrays and configured wrappers, with and without a template user-ID entry.
- Test stale template/draft values, whitespace, and a session changed between building and submitting.
- Test absent, malformed and blank sessions: no SAP write is sent.
- Assert that all non-user-ID payload fields and row actions remain unchanged.
- Run focused Change/Create and Services regression tests and the platform type check.
- Check the Change screen and API Settings with intercepted requests, without modifying live SAP records. Live SAP acceptance requires a real signed-in submission after deployment.
