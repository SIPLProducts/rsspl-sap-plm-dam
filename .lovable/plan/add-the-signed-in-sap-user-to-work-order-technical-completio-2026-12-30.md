# Add the signed-in SAP user to Work Order Technical Completion

## Goal
Add the dynamically logged-in SAP user's ID as `TECHCOMPLETED.ZUSER_ID` in the Technical Completion (TECO) request used by Work Order Actions. Preserve every existing payload mapping, confirmation, validation, response message and refresh behavior.

## Confirmed current behavior
- `src/lib/sapWorkOrderTechComplete.ts` selects the active PUT configuration with a `TECHCOMPLETED` root key and overlays `AUFNR`, `TECO_REF_DATE`, `TECO_REF_TIME` and `QMNUM` on its configured template.
- The supplied template places `ZUSER_ID` inside `TECHCOMPLETED`, after `QMNUM`.
- Work Order Actions and the Change Work Order action both call the same `technicallyCompleteWorkOrder` helper; neither needs a new caller argument or UI change.

## Implementation
1. Reuse `getSapSession()` in the shared Technical Completion helper, trim the current SAP user's ID, and require a non-empty value before loading settings or sending any SAP request. Do not fall back to a template value, connection username or demo role.
2. Extend `buildWorkOrderTechCompletePayload` to accept the current user ID and write it to `TECHCOMPLETED.ZUSER_ID`, matching an existing key case-insensitively and adding the standard key when an older template omits it.
3. Keep `ZUSER_ID` inside `TECHCOMPLETED`; do not add a top-level field or change `AUFNR`, `QMNUM`, reference date/time, other configured fields, CSRF handling, SAP result interpretation or list refresh.
4. Leave the Work Order Actions dialog, buttons and Change Work Order caller unchanged. The shared helper will supply the current SAP user consistently at either existing entry point.

## Verification
- Extend `src/test/sapWorkOrderTechComplete.test.ts` to prove the exact outgoing payload, replacement of stale template IDs, support for templates without the key, preservation of key casing and other fields, and a fresh user ID on each attempt.
- Add missing, blank, malformed and non-string SAP-session cases proving the action stops before settings or SAP calls and never uses a fallback identity.
- Run the focused Technical Completion, dialog and related Work Order payload tests, then check the platform build result.
- Exercise Work Order Actions in Chromium with intercepted settings/proxy responses: confirm the Technical Completion dialog, verify the outgoing `TECHCOMPLETED.ZUSER_ID`, and confirm the existing SAP result and refresh behavior without making a live SAP request.
- Commit the change. No QAS deployment or live SAP write is included.
