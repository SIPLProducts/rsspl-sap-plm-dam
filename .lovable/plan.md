# Fix Notification list/Display mapping for the Get Notifications reply

## What is wrong
SAP's Get Notifications reply now returns flat, readable names:
`notificationType, shortText, functionalLocation, equipmentNumber, maintenancePlant, dateOfNotification, createdBy, priority, notificationStatus, notificationNumber`.

The screen still looks for the old SAP-style names inside a `notification` block (`notification.qmart`, `notification.qmtxt`, `notification.tplnr`, `notification.equnr`, `notification.iwerk`/`swerk`, `notification.qmdat`...). Only Notification No and Status match, so every other column shows "—", and filters (type, plant, equipment, functional location, date) and the Display screen get empty values.

## Fix (same API, no new integration)
1. Add one alias table that links each readable name to its SAP field:
   - notificationType -> QMART
   - shortText -> QMTXT
   - functionalLocation -> TPLNR
   - equipmentNumber -> EQUNR (trailing spaces trimmed)
   - maintenancePlant -> SWERK (also used as Plant when IWERK is absent)
   - dateOfNotification -> QMDAT (YYYYMMDD shown as a date)
   - createdBy -> ERNAM / createdBy
   - priority -> PRIOK
2. Use it when reading the reply into notification records, so filters, charts, Display and Edit screens receive these values.
3. Use it when filling table columns: if `notification.qmart` is not present, read `notificationType` from the same row, etc.
4. Avoid duplicate columns: a live key already covered by a configured column (e.g. `notificationType` vs "Notification Type") is not added again.
5. Fields SAP does not send (Planner Group, Work Center...) stay as blank "—"; nothing is invented.

## Not changed
API settings entry, request, Create/Change/status actions, validations, payloads.

## Technical details
- `src/lib/sapNotifications.ts`: add `NOTIFICATION_FIELD_ALIASES`; extend `valueByKey` calls in `normalizeNotificationRows`; fallback in `notificationValueAtPath`; alias-aware dedupe in `buildNotificationDisplayFields`.
- Test in `src/test/sapNotifications.test.ts` using the supplied reply row (160000001261): type R6, short text "I D FAN MP", FL 3750-BOILR1-GRATE1, equipment 100000069, plant 3750, date 2026-11-18, and no duplicate columns.
- Publish needed for the live site.
