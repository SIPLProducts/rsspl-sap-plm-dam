# Show proper placeholders for End of Malfunction Date/Time

## What changes
In the Notification Malfunction Data tab (Create, Edit, Display), the End of Malfunction Date and Time boxes currently show `00.00.0000` and `00:00:00`. These are SAP's "empty" values being shown as text. They will instead appear empty with the same grey placeholders as the Start boxes: `DD.MM.YYYY` and `HH:MM:SS`.

## What stays the same
- The value stored and sent to SAP is not touched unless the user types or picks a new date/time.
- Validations, calendar/clock pickers, the downtime calculation and Save behavior are unchanged.

## Technical details
- In the shared date/time inputs used by Notification fields (`SapDateInput` / `SapTimeInput` render path in `CreateNotification.tsx`), treat an all-zero value (`00000000`, `00.00.0000`, `0000-00-00`, `000000`, `00:00:00`) as blank for display only, so the existing placeholder shows.
- No change to `apiFieldValues`, payload shaping or form-dirty tracking.
