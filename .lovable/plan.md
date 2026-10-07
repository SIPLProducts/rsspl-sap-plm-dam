# Notification Change payload: include new API fields dynamically

## Goal
The Notification Change (PUT) payload must include the newly added API request fields — `DESSTTIME`, `DESENDTM`, `ENDMLFNDATE`, `ENDMLFNTIME`, `LONG_TEXT`, plus `USER_RESPONSIBLE`, `EFFECT`, `DOWNTIME`, `STRMLFNTIME` — with actual entered/live values, matching the user's sample:

```text
{ "CHANGE": { "QMNUM": "...", "EQUNR": "...", "QMTXT": "...", "PRIOK": "...",
  "MSAUS": "X", "STRMN": "...", "DESSTTIME": "103000", "LTRMN": "...",
  "DESENDTM": "170000", "AUSVN": "...", "ENDMLFNDATE": "...", "AUZTV": "...",
  "ENDMLFNTIME": "...", "LONG_TEXT": "..." } }
```

Response `[{ MSGTXT, NUMBER, STATUS }]` is already parsed by the existing business-result logic — no change needed there.

## Current gaps (confirmed by reading the code)
1. `buildChangeNotificationPayload` (`src/lib/sapNotificationChange.ts`) overlays edits onto the configured PUT template but **drops any incoming key that is not already in the template** — so new fields like `LONG_TEXT` are silently removed when the configured Change template predates them.
2. `applySapRowToForm` (`src/pages/CreateNotification.tsx`) only copies live SAP values into keys **already present** in `configuredPayload` — a live `LONG_TEXT`/`DESSTTIME` value is never captured if the configured payload lacks that key.

## Changes

### 1. `src/lib/sapNotificationChange.ts`
- After overlaying the configured `CHANGE` template, append incoming keys that are missing from the template (case-insensitive match), preserving the incoming key's casing and applying the existing date/time leaf formatting. Arrays and nested objects keep current behavior. Configured template keys and their casing/values still win for untouched fields — the "preserve configured blanks" contract is unchanged.

### 2. `src/pages/CreateNotification.tsx`
- `applySapRowToForm`: also add live scalar keys (non-array, not in `EXISTING_HEADER_KEYS`) that are absent from `configuredPayload`, so every new field from the GET response is captured and later included in the Change payload. Existing behavior for known keys is unchanged.
- No other form, UI, or flow changes — the dynamic extra-field inputs already render these keys and write them into `configuredPayload`, which `buildChangePayload` already spreads into `CHANGE`.

### 3. Tests — `src/test/sapNotificationChange.ts` (or existing test file)
- New test using the user's exact sample payload: a configured PUT template missing `LONG_TEXT`/`DESSTTIME`/`DESENDTM`/`ENDMLFNDATE`/`ENDMLFNTIME` still produces a `CHANGE` body containing them with the entered values; date/time fields are compacted (`103000`, `20261004`); template keys keep configured casing and blanks.
- Regression: existing Change tests (template preservation, blank preservation, CSRF flow) keep passing.

## Out of scope
- No changes to Create, Display, FETCH, middleware, or any other screen.
- No hardcoded field values — keys and values come from the live GET response, the active API configuration, and user input.

## Verification
- Run notification test suite + full tests, typecheck, build.
- Browser check: edit a notification with the stubbed live payload, save, and confirm the proxied PUT body contains the new fields with correct values.
