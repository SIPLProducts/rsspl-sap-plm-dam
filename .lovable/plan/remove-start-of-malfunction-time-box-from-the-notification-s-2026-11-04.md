# Remove "Start of Malfunction Time" box from the Notification screen

- Hide the separate **Start of Malfunction Time** box (from the screenshot) in Create, Edit and Display.
- The combined Malfunction Start date/time picker stays and still sets the start time, so what goes to SAP doesn't change.
- No other fields, layout, payloads or validations change.

## Technical details
- `src/lib/notificationFieldGroups.ts`: add `strmlfntime` and `startofmalfunctiontime` to the existing presentation-only `hiddenHeaderFields` set (value stays in the request).
- Add a check in `src/test/notificationFieldGroups.test.ts` that this field is hidden; update any existing test that expects the box visible; run both Notification test files.
