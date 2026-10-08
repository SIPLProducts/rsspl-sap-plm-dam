# Notification Object Part F4 integration

## Goal
Connect Object Part fields in Notification Create and Change to the configured SAP F4 API, displaying live choices and sending selected values in the save requests without changing unrelated behavior.

## Confirmed mapping and current behavior
- The supplied response maps Object Part Group to `OTGRP`, Object Part Code to `OTEIL`, and Object Part Code Text to `ITEM_CODE_TEXT`. The specification maps that request text key to SAP `TXTCDOT`; retain the API request key.
- The Items grid currently has manual Object Part group/code inputs. Item Code Text is retained in row data and save composition but has no visible column.
- Cause, Task, Damage, and Activity already share configured F4 requests, independent lookup state, delayed input handling, and stale-response protection.
- Create and Change overlay nested item values onto configured row templates; unsupported nested keys are omitted. Change currently falls back to live Object Part group/code when an entered value is blank.

## Changes
1. **Fetch Object Part choices dynamically**
   - Extend the existing F4 flow with `FIELD: OBJECT_PART`.
   - Use the active configured Notification POST endpoint and middleware. Preserve the complete configured request template and overlay `ACTION: FETCH`, `FETCH_TYPE: F4`, `FIELD: OBJECT_PART`, and the current entered/API Notification Type.
   - Do not embed the supplied URL, `M1`, groups, codes, or descriptions.
   - Add independent Object Part cache, loading, error, and Retry handling using the existing delay and stale-response safeguards.

2. **Connect the Items fields**
   - Replace Object Part Group and Code inputs with live selectors. Code choices depend on the selected group.
   - Selecting a code fills its returned Object Part Code Text; show that text in an additional Items column.
   - Honor response `targetFields`, with the supplied technical-key mapping as a fallback only. Preserve existing key casing and unmatched saved SAP values.
   - Changing the group clears incompatible code/text values without touching Damage fields, item text, item number, or other rows. Keep new rows blank until user selection or API hydration.

3. **Preserve selected values in Create and Change**
   - Verify Object Part group/code/text reach the correct `ITEMS` row in both configured save requests.
   - Prevent Change's live-value fallback from restoring a cleared Object Part code after a group change.
   - Preserve wrappers, configured hidden values, row metadata, and unrelated fields.
   - If a selected Object Part value cannot be represented by the configured Items collection or target keys, show a configuration error instead of silently dropping it or altering saved API settings.
   - Leave Cause, Task, Damage, Activity, technical-object fetch, Notification Display, creation confirmation, and add/delete behavior unchanged.

## Validation
- Use the uploaded response only as a test fixture, never as production options.
- Test request overlays, target metadata/defaults, dependent codes, text population, group-change clearing, errors, and existing-value retention.
- Test Create/Change payloads with wrapped and mixed-case templates, hidden row metadata, multiple items, and missing target keys.
- Verify both forms in the browser: add/load an item, select Object Part group/code, confirm text, and inspect outgoing Create/Change values. Confirm Damage selections remain unchanged.
- Verify rapid Notification Type changes and Retry cannot show outdated results or errors; run focused Notification regression tests and check preview errors.
- Attempt live SAP checks where connectivity permits. Distinguish supplied-response verification from live SAP verification; do not claim a real SAP create/update without a confirmed response.

## Technical details
- Extend `src/lib/sapNotificationCauseF4.ts` rather than adding a separate SAP client.
- Update Object Part lookup state, Items selectors, hydration, and save validation in `src/pages/CreateNotification.tsx` using existing design-system controls and payload builders.
- Add focused Object Part F4 and save-contract regression tests.