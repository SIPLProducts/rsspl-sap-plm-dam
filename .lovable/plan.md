# Notification Dates tab: map new Fetch Notification reply fields

The Fetch Notification reply (PUT /dam/notification/notification) now returns six extra header fields. Four already show on the Dates tab; the two Technical Inspection fields are read from the wrong SAP names, so they appear blank.

| SAP field | Description | Today |
|---|---|---|
| QMDAB | Date for Notification Completion | Shown (Completion Date) |
| QMZAB | Completion Time of Notification | Shown (Completion Time) |
| BEZDT | Notification Reference Date | Shown (Reference Date) |
| BEZUR | Notification Reference Time | Shown (Reference Time) |
| INSPK | Name of Person Responsible for Technical Inspection | Not read - add |
| DATAN | Date of Technical Inspection | Not read - add |

## Changes
- Dates tab (Notification Change and Display only): "Tech. Inspection by" reads INSPK and "Tech. Inspection on" reads DATAN, keeping the current fallback names so nothing that works today stops working.
- Labels updated to the SAP descriptions where they differ (e.g. "Person Responsible for Tech. Inspection", "Date of Technical Inspection"); keys unchanged.
- Blank SAP dates/times (0000-00-00, 00:00:00) keep showing as empty.
- Fields stay read-only and are not added to the Save payload; Create screen, other tabs and all API calls are unchanged.

## Technical details
- `src/pages/CreateNotification.tsx`: `liveSapValue(headerRow, 'INSPK', 'TECH_INSPECTION_BY', 'ERNAM_TI')` and `liveSapValue(headerRow, 'DATAN', 'TECH_INSPECTION_ON', 'DATE_TI')`.
- `src/components/shared/NotificationWorkspace.tsx`: label text only.
- Add a small test using the uploaded sample (INSPK "TECHNICAL IN", DATAN 2026-12-03, QMDAB 0000-00-00 → blank).
