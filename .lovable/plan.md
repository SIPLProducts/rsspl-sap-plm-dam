# Widen Notification Damage Fields

## Scope
Increase only the **Damage Grp** and **Damage Code** fields highlighted in the supplied screenshot, within **Items → Object & Damage Parts**. Apply the same presentation in Create, Change, and Display Notification.

## Confirmed current layout
- Both Damage columns and their selectors currently use a 12rem minimum width.
- The neighboring Object Part columns already use a 20rem minimum width.
- All three Notification modes share this item-table rendering.

## Changes
1. Increase the Damage Grp and Damage Code columns and selectors to a 20rem minimum width, matching the neighboring Object Part fields.
2. Keep headers aligned with their fields and preserve existing field heights, row spacing, column order, buttons, and surrounding layout.
3. Retain horizontal scrolling within the table on narrower screens rather than squeezing the wider fields or expanding the whole page.
4. Leave Item Text, other tabs, field values, selection behavior, validations, SAP mappings, and request bodies unchanged. Display remains read-only.

## Technical details
Limit changes to the two Damage column widths and the Damage-specific sizing branch in the shared item selector. Do not widen the separate Cause, Task, or Activity selectors or change global table styles.

## Verification
- Check Create, Change, and Display with representative long group/code descriptions.
- Verify both widened fields align with their headers and are at least 20rem wide.
- Check horizontal scrolling at a narrower Windows-style viewport and at the standard preview size.
- Exercise Damage group/code selection and manual Item Text retention, and run the relevant existing Notification tests.
- Confirm the final build check is clean. No live SAP writes or QAS deployment are included.
