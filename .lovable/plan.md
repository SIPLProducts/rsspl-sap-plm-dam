# Load Notification details from SAP "Fetch Notification" in Edit and Display

## What changes for you
- Opening a notification in **Display** or **Edit** asks SAP for that one notification (PUT `/dam/notification/notification` with `{"QMNUM": "<number>"}`), using the "Fetch Notification" entry already in API Settings.
- Every field in SAP's reply fills the screen: header (type, text, functional location, equipment, planner group, plants, work center, breakdown, revision, downtime + unit, reported by, priority, dates/times, malfunction start/end, effect, status, order, company code), long text, and the Items, Causes, Tasks and Activities tabs.
- **Display**: all fields and table rows read-only. **Edit**: the same values, editable; Save keeps sending exactly what it sends today.
- Empty values from SAP show blank; nothing is filled with sample or default values.
- The Notifications list keeps using the existing list API; it is not touched.

## How it works
1. **Find the API** by its shape, not its name: an active PUT to `*/notification/notification` whose request template has `QMNUM` and **no** `ACTION` (Postpone, Release, Complete, Deletion Flag, Change all carry an ACTION, so they can never be picked). CSRF is fetched first as for other PUTs; the body sent is the saved template with only QMNUM replaced (zero-padded to 12 digits).
2. **Read the reply** (array or single object). Accept it only if its `qmnum` matches the opened notification; otherwise show "Notification not found in SAP" and keep the screen empty instead of showing another record.
3. **Map the reply** onto the screen's existing SAP names through one alias table: e.g. `longText`→long text, `malfunctionTplnr`/`malfunctionEquipment`, `endmlfndate`/`endmlfntime`, `items`→ITEMS (`itemCodeText`→ITEM_CODE_TEXT, `damageCodeText`→DAMAGE_CODE_TEXT), `cause` (`itemSortNo`, `causeCodegrp`, `causeCode`, `causeCodeText`), `task`, `activity`. Dates like `2026-10-16` and times like `12:11:12` are converted to the screen's formats.
4. **Fallback**: if no Fetch Notification API is active, the screen keeps today's behavior (list GET), so nothing breaks before it is set up.
5. Save-verification after Edit re-reads through the same fetch, so the comparison uses full details.

## Technical details
- New `src/lib/sapNotificationFetch.ts`: `pickNotificationFetchConfig`, `buildNotificationFetchBody`, `parseNotificationFetchReply` (uppercases keys, applies aliases, normalizes dates/times, returns header + child arrays in the shape `notificationEditRows` produces).
- `CreateNotification.tsx`: `findSapNotificationRow` and `verifySapNotificationUpdate` try the fetch API first, else current GET. Display mode already renders read-only; no layout, validation or Create/Change/status-action change.
- Tests `src/lib/sapNotificationFetch.test.ts` with the uploaded sample (110000000615): picks the no-ACTION PUT over action PUTs, sends `{"QMNUM":"110000000615"}`, maps 3 items / causes / tasks / activities, keeps blank fields blank, rejects a mismatched qmnum.
- AGENTS.md rule: Notification detail fetch is identified by PUT to */notification/notification with QMNUM and no ACTION.
