# Description Field Character Limit Check

## Finding
- The Description (QMTXT) field in `src/pages/CreateNotification.tsx` is a plain `Input` with no `maxLength` attribute and no truncation logic.
- A full search of the Notification screen code found no 20-character (or any) limit applied to Description or any other free-text field.
- The value is passed to SAP exactly as typed (`QMTXT: description.trim()`), with no slicing or shortening.

## What this means
- The app itself does not restrict the Description length; users can already type a full description.
- If text appears cut off after saving, the limit comes from SAP itself: the standard SAP field QMTXT (notification short text) holds a maximum of 40 characters, and SAP silently truncates anything longer. This cannot be removed from the app side.
- For longer text, the existing Long Text (LONG_TEXT) field on the same tab is the correct place — it accepts multiline, unlimited-length text.

## Change to make
1. Widen the Description input so it comfortably shows a full 40-character SAP short text (it currently shares a row with the Breakdown Indicator), keeping the side-by-side layout on wide screens and stacking on narrow screens.
2. Add `maxLength={40}` matching SAP's own QMTXT limit, so users see the boundary while typing instead of having SAP silently cut the text off after save.
3. No other changes: validation, payload keys, Long Text, and all other fields and functionality stay exactly as they are.

## Verification
- Type a description longer than 40 characters and confirm typing stops at 40 with the full value visible.
- Save in Create and Edit and confirm the payload sends the full typed value unchanged.
- Confirm Breakdown Indicator, Long Text, and all other fields behave as before.
