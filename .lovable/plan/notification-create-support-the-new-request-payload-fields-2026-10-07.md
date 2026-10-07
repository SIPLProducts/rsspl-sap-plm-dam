# Notification Create — support the new request payload fields

## Goal
The Notification Create POST must send the newly added API request fields from the uploaded payload (`ACTION`, `USER_RESPONSIBLE`, `LONG_TEXT`, `EFFECT`, `DESSTTIME`, `DESENDTM`, `STRMLFNTIME`, `ENDMLFNTIME`, `ENDMLFENDATE`, and new collection row keys like `ITEM_CODE_TEXT`, `DAMAGE_CODE_TEXT`, `CAUSE_CODE_TEXT`, `TASK_CODE_TEXT`, `TASK_STATUS`, `ACT_CODE_TEXT`) — dynamically, with no hardcoded values and no change to existing behavior.

## Current state (verified)
- `buildCreateNotificationPayload` (`src/lib/sapNotificationCreate.ts`) overlays screen values onto the active POST config's body template, but **drops any key not present in the template** (`overlayConfigured` only writes matching keys).
- The fallback `CREATE_NOTIFICATION_SAMPLE_PAYLOAD` lacks the new fields, so if the configured template is missing them they are silently dropped.
- `buildSapPayload` (`src/pages/CreateNotification.tsx`) does not pass `ACTION`, `USER_RESPONSIBLE`, `LONG_TEXT`, or `EFFECT`; the form has no inputs for these, so they must come from the configured template values.
- The response parser (`getSapCreateNotificationBusinessResult`) already reads `STATUS`/`MESSAGE`/`NOTIFICATION_NUMBER`/`NOTIFICATION_STATUS`, so the new response shape works as-is.

## Changes

### 1. `src/lib/sapNotificationCreate.ts`
- Update `CREATE_NOTIFICATION_SAMPLE_PAYLOAD` to the new shape from the upload: add `ACTION`, `USER_RESPONSIBLE`, `LONG_TEXT`, `EFFECT`, `DESSTTIME`, `DESENDTM`, `STRMLFNTIME`, `ENDMLFNTIME`, `ENDMLFENDATE` (keeping the existing `ENDMLFNDATE`), and add the new row keys (`ITEM_CODE_TEXT`, `DAMAGE_CODE_TEXT` on ITEMS; `CAUSE_CODE_TEXT` on CAUSE; `TASK_CODE_TEXT`, `TASK_STATUS` on TASK; `ACT_CODE_TEXT` on ACTIVITY). All values blank — structure only, no hardcoded data.
- No change to `overlayConfigured` merging rules (template keys + casing preserved, configured values kept when the screen doesn't supply them).

### 2. `src/pages/CreateNotification.tsx` (`buildSapPayload`)
- Add `ACTION: 'CREATE'` to the overlay so the create call always sends the create action when the template includes an `ACTION` key.
- No other overlay changes: `USER_RESPONSIBLE`, `LONG_TEXT`, `EFFECT`, and the new row keys flow from the active API configuration's template values (or from fetched/collection row state where the screen already manages it).

### 3. Tests — `src/test/sapNotificationCreate.test.ts`
- Add a test: given a template with the new fields and the uploaded screen values, the built payload contains `ACTION: 'CREATE'`, preserves configured `LONG_TEXT`/`EFFECT`/`USER_RESPONSIBLE` values, and keeps the new row keys with their entered values.

## Out of scope
- No new UI inputs on the create form (fields without inputs keep their configured template values).
- No changes to Change/PUT flow, display table, middleware, or any other screen.

## Verification
- Unit tests pass; typecheck; build.
- Browser check of Create Notification with a stubbed POST config containing the new template, confirming the sent payload matches the uploaded shape.
