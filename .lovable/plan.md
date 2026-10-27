# Fill required and malfunction dates from SAP when Priority is chosen

## What the user will see
On Create Notification (and Edit, only after the user changes Priority), choosing a Priority with a Notification Type filled in calls the "Fetch Priority in Notification" API card. When SAP replies with STATUS TRUE, the form fills in:
- Required Start Date / Required Start Time
- Required End Date / Required End Time
- Malfunction Start Date / Malfunction Start Time

Rules:
- Blank SAP values (`0000-00-00`, `00:00:00`, empty) never overwrite what is already in the form. So the malfunction end, breakdown and downtime fields are left alone.
- If SAP fails, its message shows in red under Priority and the form stays as it is.
- Display makes no calls. Opening a saved notification in Edit doesn't overwrite its saved dates.
- If the user changes Priority or Type again quickly, only the newest reply is used.

## Unchanged
Save/Create/Change payloads, the downtime calculation (which may re-run on its own when the malfunction start changes), other fields, buttons and popups.

## Technical details
- New `src/lib/sapNotificationPriority.ts`:
  - `selectPriorityTimingConfig(configs)`: active POST card whose template has `ACTION=FETCH` and `FETCH_TYPE=PRIORITY_TIMING`.
  - `buildPriorityTimingPayload(cfg, qmart, priok)`: overlays QMART/PRIOK on the template, matching key case.
  - `parsePriorityTimingResult(body)`: succeeds only on STATUS TRUE. Returns non-blank dates (`YYYY-MM-DD`) and times (`HH:mm:ss`).
  - `fetchPriorityTiming` uses `callSapViaProxy`.
- `CreateNotification.tsx`: effect keyed on `notifType|priority`, with a sequence guard and an edit-hydration guard (same pattern as downtime).
  - Sets `reqStartDate`, `reqEndDate`, `malfuncStartDate`, `malfuncStartTime`.
  - Writes the required start/end times into existing `DESSTTIME` / `DESENDTM` (or `DESSENDTM`) keys in `apiFieldValues`, never creating new keys.
  - Shows a loading/error line under Priority.
- Tests: config selection, payload overlay, parsing (blank dates skipped, STATUS FALSE rejected).
- The card in the screenshot has no SAP system selected. It inherits the active system, like the other cards.
