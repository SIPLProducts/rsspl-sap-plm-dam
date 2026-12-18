# Compact read-only Cause Sort No

## Changes
- In Notification Create, Change, and Display, render Cause Sort No as a read-only value of `1` on every cause row.
- Treat this as display-only: retain each row's underlying SAP cause sort number, loaded data, and current request payload behavior. Do not assign `1` into row state or payload builders.
- Match the compact Cause Item Sort Number control: 4rem width, centered text, and the same control height. Scope the styling to Cause Sort No only.
- Keep the existing Item Sort Number sequence, cause-to-item links, row ordering, Add/Remove, lookups, other fields, and API mappings unchanged.
- Do not add a Cause Sort No column to configurations that do not already supply it.

## Verification
- Test multiple cause rows with distinct underlying numbers and blanks: all displayed Cause Sort No fields show `1` and cannot be edited.
- Verify adding/removing rows retains the display rule while Item Sort Number sequencing and other cause fields remain unchanged.
- Check existing payload tests to confirm SAP values are not overwritten by the display value.
- Check the latest build result and verify Create, Change, and Display in the browser, including equal control widths and read-only behavior.
- No live SAP writes or QAS/Production deployment are included.
