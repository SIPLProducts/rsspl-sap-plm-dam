# Notification table: show only fields SAP returns

## Change
The table currently shows every column from the API Settings field list (Planner Group, Work Center, Breakdown Indicator...) even when SAP's reply doesn't contain them, so they are always "—".

New rule: a column is shown only when at least one fetched row actually contains that field (matched by name, including the readable-name aliases such as notificationType = QMART). With today's reply that gives exactly the 10 fields: Notification No, Status, Type, Short Text, Functional Location, Equipment Number, Maintenance Plant, Date of Notification, Created By, Priority.

- Columns follow the order of the fields in SAP's reply; header text uses the configured label when one matches, otherwise a readable name from the SAP key.
- A field that is in the reply but empty or null (e.g. shortText "") keeps its column and shows a truly blank cell (no "—", no default, no dummy value). Priority "" shows blank instead of a default "Low" badge; Status keeps SAP's own value.
- If SAP later adds fields, they appear automatically; nothing is hardcoded.
- Before any data loads (or when SAP returns no rows) the configured columns stay as today.
- Select checkbox, row actions, status/priority badges, number link, filters, charts and Display/Edit are unchanged. API Settings are not modified.

## Technical details
- `buildNotificationDisplayFields` in `src/lib/sapNotifications.ts`: when rows exist, walk live response paths in order; for each, use the configured field with the same alias key (for its label) or a generated one; drop configured fields no row contains.
- Update/add tests in `src/test/sapNotificationReadableKeys.test.ts` with the supplied row: exactly 10 columns, no Planner Group/Work Center, shortText column kept while empty, empty/null cells render blank, empty priority not defaulted.
- `src/pages/Notifications.tsx`: table cells use a blank for empty values instead of "—"; priority badge only when SAP sent a priority.
