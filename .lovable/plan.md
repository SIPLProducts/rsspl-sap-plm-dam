# Notification Display Table — New API Response Fields

## Goal
Show the new Notification GET response fields (`notificationNumber`, `notificationStatus`, nested `notification.*` fields, and `items` / `cause` / `task` / `activity` arrays) in the Notification Display table, fully dynamically from the live response. No hardcoded values, no changes to existing functionality.

## Current state (verified)
- `src/pages/Notifications.tsx` already derives table columns dynamically via `buildNotificationDisplayFields(rows, configuredFields)` and reads each cell with `notificationValueAtPath(n.SapResponse, path)`.
- `src/lib/sapNotifications.ts` retains the full wrapper row as `SapResponse`, and `notificationResponsePaths` already enumerates nested `notification.*` paths and arrays as single `[]` columns.
- Gaps for the new payload shape:
  1. `mapStatus` does not handle comma-separated statuses like `"OSNO, OSTS"` — it falls back instead of using the first valid status token.
  2. The `notificationStatus` column renders the mapped status badge, not the actual response value (e.g. `OSNO, OSTS`).
  3. Array columns (`items[]`, `cause[]`, `task[]`, `activity[]`) render as raw JSON strings — unreadable.
  4. New normalized fields (`longText`, `effect`, `userResponsible`, `downtime`, malfunction FL/Equipment) are only reachable via response paths; confirm they surface as columns with clean labels.

## Changes

### `src/lib/sapNotifications.ts`
- `mapStatus`: split comma-separated `notificationStatus` values and use the first token that matches a known status (OSNO/ORNO/NOPR/NOCO); keep existing fallbacks unchanged.
- Add a readable array formatter: `formatNotificationDisplayValue` (or a new helper) renders array-of-objects columns as a compact dynamic summary (e.g. per-row `code — text` pairs joined by line breaks) built from the row's own keys — no hardcoded field lists.
- Ensure `userResponsible`, `longText`, `effect`, `downtime`, `malfunctionTplnr`, `malfunctionEquipment` normalize into the row (trimmed, dates/times cleaned) so filters/detail views can use them; they also appear as dynamic columns automatically.

### `src/pages/Notifications.tsx`
- `notificationStatus` column: show the actual response value (e.g. `OSNO, OSTS`) alongside/instead of the mapped badge, so the table reflects real API data.
- Array cells: render the dynamic summary with line breaks instead of raw JSON.
- Everything else (filters, charts, pagination, create/edit navigation, highlight) stays untouched.

## Tests & verification
- Add/extend `src/test/sapNotifications.test.ts`: normalize the uploaded sample payload; assert new columns appear (notificationNumber, notificationStatus, notification.qmart … notification.effect, items[], cause[], task[], activity[]), status maps from `OSNO, OSTS` to OSNO, and array formatting is readable.
- Run focused tests + typecheck, then browser-check the Notifications screen: new columns visible with live values, existing filters/charts/edit flow unchanged.

## Out of scope
- No changes to Create/Change notification payloads, middleware, or other modules.
