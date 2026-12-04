# Carry Order Type from Notification into Work Order Create

When you click "Work Order" on a notification row, the Work Order Create screen opens with the Order Type field already set to that notification's Order Type (e.g. ZM06). You can still pick a different Order Type from the dropdown before saving.

Only applies when opening Work Order Create from a notification. Opening Work Order Create normally, and Change/Display, stay exactly as today. If the notification has no Order Type, the field stays as it is now.

## Technical details
- `src/lib/sapNotifications.ts`: add `OrderType` to the normalized notification, read from the live row's `AUART` (aliases `OrderType`, `ORDER_TYPE`) — the same SAP value the list's Order Type column shows.
- `src/lib/notificationToWorkOrder.ts`: add `OrderType` to `WorkOrderPrefill`; `applyWorkOrderPrefill` already only overlays non-blank values onto Create, and Create's form already maps `OrderType` to `AUART`, so no payload changes.
- If the value isn't one of the dropdown codes (ZM01–ZM07), keep it as the current selection so nothing is lost.
- Extend `notificationToWorkOrder.test.ts`: notification with AUART `ZM06` → prefill OrderType `ZM06`; blank → template value kept.
