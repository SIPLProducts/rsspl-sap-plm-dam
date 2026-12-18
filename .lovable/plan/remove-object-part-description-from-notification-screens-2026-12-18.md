# Remove Object Part Description from Notification screens

## Scope
Remove the visible Object Part Description column from the Object Parts tab in Notification Create, Change, and Display. These screens share the same table in `src/pages/CreateNotification.tsx`.

## Changes
- Remove only the Object Part Description header and its input cell.
- Adjust the empty-table row to span the remaining five columns.
- Remove the unused description-editability variable after removing its input.
- Keep Item, Object Part Grp, Object Part Code, Item Text, and item removal unchanged, including their existing sizing and alignment.
- Preserve description data internally, Object Part lookups, API response/request mappings, SAP payload builders, validations, and manual-only Item Text behavior. Do not revert commits or alter the Damage Parts tab.

## Verification
Update the affected screen tests to confirm the description field is absent in all three modes while Item Text and Object Part selection continue working. Retain existing payload tests, run relevant Notification tests, check the latest build results, and verify the three screens in the browser before reporting completion. No QAS or Production deployment is included.
