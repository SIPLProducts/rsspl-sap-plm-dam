# Fix: Person Responsible for Tech. Inspection not reaching SAP

## What we saw
- Screen (Change Notification > Dates > Completion Dates) shows "vinaykumar".
- The request sent to SAP had `"inspk": "vinay"` — an older value — so the latest typing was lost.
- The value is limited to 12 characters (SAP INSPK), so "vinaykumara" (11) must go through in full.

## Current code (read)
- The box writes into a small "inspection edits" state that is tied to the notification number.
- Save builds the Change request from that state; if the state is not matched to the current notification number (e.g. number format differs after a refresh, like `120000000050` vs `000120000000050`), the app silently falls back to the old SAP value ("vinay") while the box can still show the typed text.
- Root cause is not yet confirmed; step 1 confirms it.

## Steps
1. Reproduce in a test: open an edit notification, type "vinaykumara" in Person Responsible for Tech. Inspection, build the Change request, and check `inspk`.
2. Fix the binding so the box and the Save request always read the same single value:
   - Match the notification number in a format-neutral way (ignore leading zeros) for both display and Save.
   - Read the latest typed value at the moment Save is pressed (no stale copy).
   - Do the same for Date of Technical Inspection (`datan`), which uses the same mechanism.
3. Keep: 12-character limit, the configured key casing (`inspk`/`datan`), all other fields, CSRF, success checks and messages. `USER_RESPONSIBLE` is not changed.
4. Add tests: typed "vinaykumara" is sent as `inspk: "vinaykumara"`; untouched box sends the live SAP value; values over 12 characters are cut to 12.

## Technical details
- Files: `src/pages/CreateNotification.tsx` (inspectionEdits state at ~189, payload at ~1053, display at ~1835/1839).
- Normalize ids with a helper (digits, strip leading zeros) used in all three places; mirror edits in a ref read inside `buildChangePayload`.
- New test next to existing notification change tests.
