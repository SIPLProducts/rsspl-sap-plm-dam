# Notification Activity F4 integration

## Goal
Connect the supplied Activity F4 response to Notification Create and Change, using live SAP options and carrying selected values into the configured save requests.

## Confirmed behavior
- The uploaded response identifies Activity Group as `ACT_CODEGRP`, Activity Code as `ACT_CODE`, and Activity Code Text as `ACT_CODE_TEXT`.
- The screenshots confirm these controls belong in the existing Activities grid. The SAP specification maps `ITEM_SORT_NO` to `QLFDPOS`, `ACT_CODEGRP` to `MFGRP`, `ACT_CODE` to `MFCOD`, and `ACT_CODE_TEXT` to `TXTCDMA`; retain the API request keys rather than replacing them with internal SAP names.
- Activities currently use manual inputs and are excluded from the shared Cause/Task/Damage F4 controls.
- Activity rows already flow into Create and Change requests; the payload builders retain the configured request shape and only overlay supported nested keys.

## Changes
1. **Fetch Activity options dynamically**
   - Extend the shared F4 flow with `FIELD: ACTIVITY`.
   - Use the active configured Notification POST API and existing middleware, preserving its body template and wrappers.
   - Overlay `ACTION: FETCH`, `FETCH_TYPE: F4`, `FIELD: ACTIVITY`, and the current entered/API Notification Type (`QMART`). Never embed the supplied URL, `M1`, catalog values, groups, codes, or descriptions.
   - Give Activity its own loading, error, retry, and per-type cache state, with the existing input delay and stale-response protection.

2. **Connect the Activity fields**
   - Make Activity Code Group a selector populated from live `groups`.
   - Make Activity Code a dependent selector containing only the chosen group's returned codes.
   - Selecting a code fills Activity Code Text from the returned `codeText`.
   - Use response `targetFields` metadata, retaining configured key casing; use the supplied Activity technical-key mapping only as a fallback when metadata is absent.
   - Changing the group clears incompatible code/text values. Keep existing SAP values visible even if absent from a lookup result.
   - Keep newly added rows blank until user selection or live API hydration. Preserve Activity Text, Item Sort Number, and add/delete behavior.

3. **Preserve Create and Change contracts**
   - Confirm selected Activity group/code/text reach the corresponding `ACTIVITY` row in both configured POST Create and PUT Change requests.
   - Preserve hidden configured values, wrappers, row metadata, and unrelated fields.
   - If a configured save template lacks the Activity collection or required target keys, show a clear configuration error rather than silently dropping selections or adding unsupported keys. Do not automatically rewrite saved API settings.
   - Leave existing Cause, Task, Damage, technical-object lookup, Notification Display, and creation confirmation/error safeguards unchanged.

## Validation
- Use the uploaded response as a test fixture only, never as production options.
- Test request overlays, Activity target-field defaults/metadata, group-to-code filtering, automatic text, group-change clearing, existing values, and SAP/invalid-response errors.
- Test Create and Change payloads with wrappers, mixed-case keys, hidden row metadata, and missing Activity contract fields.
- Verify both forms in the browser: add/load Activity rows, select group/code, confirm text, and inspect outgoing save requests.
- Verify rapid Notification Type changes cannot display outdated Activity responses or errors; run relevant Notification regression tests and check preview errors.
- Distinguish fixture-based checks from live SAP verification. Attempt live checks only where the configured connection is accessible; report any access limitation without claiming SAP creation or updates were verified.

## Technical details
- Extend `src/lib/sapNotificationCauseF4.ts` rather than introducing another SAP client.
- Update Activity lookup state, row-selection routing, and shared selectors in `src/pages/CreateNotification.tsx`.
- Reuse the existing design-system controls and template-driven Create/Change builders; add focused Activity regression coverage.