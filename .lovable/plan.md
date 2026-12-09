# Notification Actions table: column order as in screenshots

## What changes
On the Notification Actions list, columns appear in this order (left to right):

1. Select
2. Notification Type
3. Notification No
4. Short Text
5. Notification Status
6. Date of Notification
7. Equipment Number
8. Functional Location
9. Priority
10. Created By
11. Maintenance Plant
12. Order Number
13. Order Type
14. Quick Actions

Any other column SAP returns that is not in this list stays visible and goes after Order Type, in SAP's order. Header alignment and cell styling stay as today.

## Not changed
Data, status badges, filters, search, selection, action buttons, frozen header, SAP calls and payloads.

## Technical details
- In `src/pages/Notifications.tsx`, sort the `displayFields` returned by `buildNotificationDisplayFields` with a fixed preferred order matched on each field's displayed label (case/space-insensitive), with a few SAP-key aliases (QMART, QMNUM, QMTXT, status, QMDAT, EQUNR, TPLNR, PRIOK, ERNAM, IWERK/SWERK, AUFNR, AUART) as fallback; unmatched fields keep SAP order after the listed ones.
- Display-only; the columns shown remain exactly the SAP reply keys.
