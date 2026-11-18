# Fix Revision mapping in Create Notification

## What I found
- Request: Create sends `REVISION`, and the SAP payload shape keeps it. That part is correct.
- Screen: the Revision box comes from one of two places.
  - If the saved Create API template already contains `REVISION`, the screen shows it as a normal configured box. What you type (e.g. `PM2026`) is stored with the other configured values.
  - Otherwise a separate local Revision box is shown.
- Bug: Create always overwrites `REVISION` with the local box value. When the configured box is the one shown, the local value is blank, so `PM2026` is replaced by an empty value before sending.
- Response: SAP's Create reply has no Revision value to read back, so nothing to map there.

## Fix
- Send the Revision value from whichever box is actually shown: the local box when it is shown, otherwise the configured box value.
- No other fields, templates, validations or result handling change.

## Technical details
- `src/pages/CreateNotification.tsx` `buildSapPayload`: replace `REVISION: screenRevision` with a value that prefers the local box only when it is rendered (i.e. no configured REVISION/Revision field in `shownFields`), else `renderedEffectValues`/`apiFieldValues` REVISION (case-insensitive key).
- Add a test asserting `PM2026` typed into a configured Revision box reaches the Create payload, and the local box still works when no configured field exists.
