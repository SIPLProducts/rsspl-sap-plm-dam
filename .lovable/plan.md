# Default date/time to "now" on Create Notification + unified pickers

## What changes for the user
- **Create Notification:** when the screen opens, every empty date box is filled with today's date and every empty time box with the current time (your device clock). This covers Notification Start Date/Time, Required Start/End Date and Time, Malfunction Start Date/Time, and any other date/time fields coming from the API settings.
- **End of Malfunction date/time stays empty** by default, so downtime is not calculated as zero by accident. (Tell me if you want it filled too.)
- **Edit and Display:** unchanged — they keep showing the values saved in SAP; nothing is overwritten.
- **Pickers:** Notification Start Date/Time and Required Start/End Date/Time switch to the same date picker (calendar + Today) and time picker (hh:mm:ss + Now) already used on the Malfunction tab. You can still type values.
- Priority auto-fill still replaces the Required/Malfunction dates when SAP sends them; manual edits after that are kept.

## What stays the same
- What is sent to SAP: same keys and the same date/time format as today (existing formatting is reused, nothing hard-coded).
- Downtime calculation, Priority timing, Save/Create logic, Display read-only behaviour.

## Technical details
- `src/pages/CreateNotification.tsx`: a one-time effect in Create mode only (not Edit/Display, not after a QR/FETCH prefill that already set a value) fills empty `notifDate`, `notifTime`, `reqStartDate`, `reqEndDate`, `malfuncStartDate`, `malfuncStartTime`, required start/end time states, and empty configured `apiFieldValues` whose type is date/time (excluding end-of-malfunction keys) using `format(new Date(), 'yyyy-MM-dd' | 'HH:mm:ss')` — the same internal format the existing request builders already convert.
- Defaults are written as the initial baseline so they don't mark the form "dirty".
- Replace the plain `Input type=date/time` and Popover calendar for QMDAT/MZEIT/STRMN/LTRMN/required times with `SapDateInput` / `SapTimeInput`, passing `disabled={isDisplayMode}`.
- Tests: new `src/test/notificationDateDefaults.test.tsx` — Create pre-fills today/now; Edit keeps SAP values; End of Malfunction stays empty.
