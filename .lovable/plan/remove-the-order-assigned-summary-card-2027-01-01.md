# Remove the Order Assigned summary card

## Requested change
Remove only the Order Assigned summary card from Notification Actions. Arrange the five remaining cards evenly across the full row, as selected.

## Implementation
1. Remove `ORNO` only from the summary-card rendering list in `src/pages/Notifications.tsx`.
2. Change that summary row's desktop grid from six columns to five columns, keeping its existing gaps, card styling and smaller-screen layout.
3. Retain the cards in this order: Total, Outstanding, In Process, Completed and Postponed.

## Preserve existing behavior
- Keep Order Assigned in the status filter and retain all underlying SAP status values and mappings.
- Keep Total counting all filtered notifications, including Order Assigned records.
- Do not change other counts, filters, table data, actions, permissions or API requests.
- Leave the separate filter-row layout and other screens unchanged.

## Verification
- Check Notification Actions in the preview: no Order Assigned summary card, five evenly sized cards filling the desktop row, and unchanged appearance on smaller screens.
- Confirm the Order Assigned filter remains available and the remaining card counts still reflect filtered notifications.
- Review the build checks after the change.

## Technical scope
Presentation-only changes to the summary-card list and its grid classes. No database, function or SAP configuration changes.
