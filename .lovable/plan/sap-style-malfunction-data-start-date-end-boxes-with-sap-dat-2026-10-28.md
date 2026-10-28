# SAP-style Malfunction Data: Start date / End boxes with SAP date & time pickers

## What you will see (Create, Edit, Display Notification -> Malfunction Data)
The current single "Start / End" box (which shows End of Malfunction Date twice) becomes the SAP layout:

```text
+ Start date ------------------------+   + Breakdown -------------------------+
| Malfunction Start   [27.10.2026 ▦] |   | [ ] Breakdown Indicator             |
| Start Malfn (T)     [16:42:48   ◷] |   | Breakdown duration [0.00] [H ▾]     |
+ End -------------------------------+   +-------------------------------------+
| Malfunction End     [__.__.____ ▦] |
| Malfunctn End (T)   [00:00:00   ◷] |
+------------------------------------+
```

- Each date box with its matching time box (start pair, end pair). Any field that showed twice now shows once.
- Other malfunction fields from the API settings (for example Effect) stay in the End box below the end date, as they are now.
- **Date picker:** shows dates as `DD.MM.YYYY`. You can type the date or pick it from a calendar popup, which has a **Today** button.
- **Time picker:** shows times as `HH:MM:SS` in 24-hour format. You can type the time or pick hours, minutes and seconds from a popup, which has a **Now** button.
- Display stays read-only, and the popups don't open there.

## What stays the same
- The values sent to SAP are unchanged. The pickers only change how dates and times look on screen. Downtime calculation, Priority timing auto-fill, validation, Save and every SAP request work as they do now.
- Other tabs and screens are unchanged.

## Technical details
- New `src/components/shared/SapDateTimeInputs.tsx`: `SapDateInput` and `SapTimeInput`, using a shadcn Popover with a Calendar (`pointer-events-auto`) or hour/minute/second lists. Each takes and returns the same value string as today (`yyyy-mm-dd` / `HH:mm:ss`) and shows SAP format. Today/Now fill the current local value.
- `CreateNotification.tsx`: replace the `type="date"` / `type="time"` inputs on the Malfunction start fields and on the configured fields shown in Malfunction Data with these components, keeping the same state setters.
- `NotificationWorkspace.tsx` and `notificationFieldGroups.ts`: split the malfunction fields into Start (start date/time) and End (end date/time, then effect/other fields), and remove duplicate keys or labels so each box shows only once. `referenceField` placeholders stay for unmapped end fields.
- Add a small test for the display format conversion and the de-duplication. Run the existing notification tests.
