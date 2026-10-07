# Notification Damage F4 integration

## Goal
Connect Damage line-item fields in Notification Create and Change to the configured live SAP POST API, with no embedded option values or sample defaults.

## Confirmed mapping
- The supplied response identifies Damage Group as `FEGRP`, Damage Code as `FECOD`, and Damage Code Text as `DAMAGE_CODE_TEXT`.
- The current Items grid uses manual inputs and incorrectly labels `FEGRP`/`FECOD` as Cause. `OTGRP`/`OTEIL` are Object Part fields according to the supplied specification.
- Cause and Task already share a configured F4 helper, with delayed lookup and protection against outdated responses.

## Changes
1. **Fetch live Damage options**
   - Extend the existing F4 flow to support `FIELD: DAMAGE`.
   - Use the active configured Notification POST endpoint, existing middleware, and configured request template.
   - Overlay `ACTION: FETCH`, `FETCH_TYPE: F4`, `FIELD: DAMAGE`, and the current entered/API Notification Type (`QMART`). Do not hardcode the supplied URL, `M1`, or response values.
   - Keep separate Damage loading/error/cache state and reuse delayed requests and outdated-response protection.

2. **Connect the Items fields**
   - Correct the labels to Object Part Group/Code (`OTGRP`/`OTEIL`) and Damage Group/Code (`FEGRP`/`FECOD`), without changing the Object Part inputs.
   - Make Damage Group a live selector; filter Damage Code options to the selected group's returned codes.
   - Selecting a code fills and displays its live Damage Code Text.
   - Use response `targetFields` metadata for assignments, preserving configured key casing.
   - Changing a group clears incompatible code/text values. Retain existing SAP values even when absent from a later lookup.
   - New rows remain blank until user input or live API values populate them. Provide loading, retry, empty, and SAP error states without erasing entered rows.

3. **Preserve requests and unrelated functionality**
   - Carry Damage group, code, and text through live edit hydration and Create/Change item composition wherever supported by the configured request contract.
   - Preserve complete configured templates, hidden SAP fields, row metadata, and existing array behavior; do not silently rewrite saved API settings or add unsupported request keys.
   - Leave Cause, Task, Activity, item numbering/text, add/delete, technical-object fetch, QR, Notification Display, and save/navigation behavior unchanged.

## Verification
- Add focused tests using the uploaded response for Damage payload construction, target-field mapping, group/code filtering, automatic text population, errors, and configured-template preservation.
- Check Notification Create and Change in the browser: add/load an item, enter Notification Type, select a Damage group/code, confirm text, and inspect outgoing requests.
- Check fast Notification Type changes cannot display an older lookup result or error.
- Run existing Notification regression tests and check the preview for errors. Distinguish supplied-response checks from live SAP verification; report any unavailable live connection explicitly.

## Technical details
- Extend `src/lib/sapNotificationCauseF4.ts` rather than introducing a separate hardcoded Damage client.
- Update Items state, hydration, controls, and payload composition in `src/pages/CreateNotification.tsx`.
- Reuse existing design-system selectors and configured Create/Change payload builders.