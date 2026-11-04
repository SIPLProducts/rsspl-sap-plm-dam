# Fix: Required Start/End Time stay empty after Priority

## What the new screenshot shows
- The update is live, and the Priority lookup does run: Required End Date changed to 06.11.2026 after you picked "2 - High".
- Only the two time boxes stay empty. These are the time boxes set up in your Notification API settings (DESSTTIME / DESENDTM). They aren't the screen's own extra boxes, which is why the label has no "(DESSTTIME)" after it.

## Root cause
When SAP's times come back, the screen only writes them into a time box that already holds a value. On a new notification those two boxes start empty, so SAP's time is dropped. The dates use a different path, which is why they update.

## Fix (one small change)
- After a Priority lookup, put SAP's Required Start Time and Required End Time into the configured DESSTTIME / DESENDTM (or DESSENDTM) boxes. This now works even when the boxes start empty, matching the box name without regard to upper or lower case.
- The screen's own extra time boxes keep working as they do now.

## Check
- Add an automatic check: a Create screen whose API settings include DESSTTIME/DESENDTM, given your sample SAP reply, should show 13:07:46 and 21:07:46.
- Run the Notification checks.
- After you approve, publish again so the live site gets the fix.

## Not changing
What SAP receives (apart from now including the times SAP itself suggested in those boxes), the Priority request, the dates, validations and saving.
