# Add the signed-in SAP user to Work Order Order Release

## Current state
- `src/lib/sapWorkOrderRelease.ts` selects the active Order Release POST configuration by its `/dam/workorder/order` address and `release` request root.
- `buildWorkOrderReleasePayload` preserves the configured body and overlays only `release.aufnr`; it does not fill the `ZUSER_ID` key shown inside `release` in the supplied API Settings template.
- `releaseWorkOrder` is shared by the Work Order Actions screen and the Release action on Change Work Order. Both already use the same confirmation and SAP-result handling.
- `getSapSession()` in `src/lib/sapLogin.ts` exposes the currently signed-in SAP user. Existing Create, Change and Fetch Work Order requests use this session without a connection-user or demo-role fallback.

## Changes
1. Extend the Release payload builder to accept the signed-in user ID and place its trimmed value in `release.ZUSER_ID`, beside the existing `release.aufnr` mapping.
   - Reuse an existing configured `ZUSER_ID` key's casing when present; otherwise add `ZUSER_ID` inside `release`.
   - Override any stale or sample template user ID.
   - Preserve the configured root, key casing, order-number mapping and every other configured field unchanged.
2. In `releaseWorkOrder`, resolve the current SAP user separately for each Release attempt and require a nonblank user before calling SAP.
   - Missing, blank, malformed or non-string session users stop Release with a clear SAP sign-in message.
   - Never substitute the API connection username, a template value or a demo role.
   - Do not add a visible user-ID field or change API Settings.
3. Leave both screen callers, their Release buttons, confirmations, list refresh, Change-screen behavior, response validation and result messages unchanged.

## Tests and verification
- Update `src/test/sapWorkOrderRelease.test.ts` with exact payload assertions for lowercase and uppercase templates, including `ZUSER_ID` inside `release`, preserved unrelated fields and replacement of stale template IDs.
- Add request-level tests proving two Release attempts use their respective current SAP users.
- Add missing, blank, malformed and non-string session tests proving Release stops before any proxy/SAP call, including when a connection username exists.
- Run the focused Work Order Release tests and related Work Order user-ID tests.
- Exercise Work Order Actions Release in controlled Chromium with an intercepted SAP response; inspect the outgoing request for the dynamic `release.ZUSER_ID` and verify the existing confirmation/result flow. No live SAP write.
- Read the latest build result after the edits and resolve any errors caused by this change.

## Technical details
- Expected request shape: `{ "release": { "aufnr": "<selected order>", "ZUSER_ID": "<current SAP user>" } }`, with the configured template's other fields and casing retained.
- Files expected to change: `src/lib/sapWorkOrderRelease.ts`, `src/test/sapWorkOrderRelease.test.ts`, project memory and the completed-work list.
- No database, API configuration, screen-layout, QAS or published-site deployment change is included.
