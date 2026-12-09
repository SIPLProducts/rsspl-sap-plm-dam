# Notification date and time boxes like Work Order

## What you will see
- On Notification Create, Change and Display, every date box (Notification Date, Required Start/End, Malfunction Start/End, Date of Technical Inspection and other date fields) uses the same calendar as Work Order: the box shows the date with a small calendar icon inside, and clicking opens the month view with Clear and Today.
- Every time box (Notification Start Time, Malfunction Start/End Time, etc.) uses the same time picker as Work Order: hours / minutes / seconds columns with AM/PM.
- The separate calendar button beside date boxes goes away. Dates show in the browser's format, as on Work Order.
- Display keeps all boxes locked; SAP blank dates/times (00000000, 00:00:00) still show empty.

## Unchanged
- What is sent to SAP, date/time formats in requests, required-field and Breakdown checks, and all other fields.

## Technical details
- New small shared `NotificationDateTimeInput` (date/time) built on the same native `Input type="date"` / `type="time" step=1` used by `WorkOrderDraftInput`, taking/returning the same `yyyy-mm-dd` and `HH:MM:SS` values `SapDateInput`/`SapTimeInput` use, and blanking SAP zero values.
- Replace `SapDateInput`/`SapTimeInput` usages in `src/pages/CreateNotification.tsx` and `src/components/shared/NotificationWorkspace.tsx` (including the malfunction-end time and inspection date). `SapDateTimeInputs` stays for any other screens.
- Run the existing Notification tests; update any that click the old "Open calendar" button.
