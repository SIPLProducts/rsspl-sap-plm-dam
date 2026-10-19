# Notification screen redesign (Designer_2 reference, top-left layout)

This applies to Create and Edit Notification and changes only how the screen looks. Parts of the reference your app doesn't have yet are left out: the Documents, Partners, Status and Change History tabs, the Check button, the equipment picture and attachments.

## Layout
1. **Header card**
   - Back arrow, "Maintenance Notification" label, a large notification number and the short text below it.
   - Next to these, small label/value columns for Type, Status (yellow badge with SAP status text under it) and Order, all filled from SAP. Created On and Created By appear only if SAP returns them.
   - Your existing buttons sit top right: solid blue Save, outlined secondary buttons, extras behind "...". Buttons only move; what they do stays the same.
2. **Tabs**: an underline tab bar (General Information, Malfunction Data, Items, Tasks, Activities). The selected tab is blue with a blue underline, and the bar scrolls sideways on phones.
3. **General Information**: panels in a 2x2 grid, each with an icon heading.
   - Reference Object: Functional Location and Equipment with search icons, plus their F4 description in small gray text underneath.
   - Notification Details: Notification Type, Short Text (required star), Status badge, Breakdown Indicator, Priority.
   - Planning & Responsibilities: Planner Group, Planning Plant, Work Centre, Reported By and Effect, each with its description beside the field.
   - Dates: Notification Date and Time on one row, then Required Start, Required End and Revision.
   - Long Text goes in a full-width panel below.
4. **Malfunction Data**: the same panel style for Start/End and Breakdown.
5. **Items / Tasks / Activities**
   - Each table sits in a panel titled with its row count, e.g. "Items (4)", with Add at the top right.
   - Tables get a light header row, row hover and a green/gray status pill wherever SAP returns a status.
6. **Responsive**: panels sit two per row on desktop and one per row on tablets and phones. Labels sit beside their fields on desktop and above them on phones.

## Unchanged
APIs, request bodies, CSRF, F4 lookups, Enter-to-fetch, validation, save guards, task and status actions, popups, permissions, row IDs and serial numbers, and hidden fields. No new data or hardcoded values.

## Technical details
- Changes are limited to presentation in `NotificationHeader.tsx`, `NotificationWorkspace.tsx` and the header/table wrappers in `CreateNotification.tsx`, plus `notification-workspace.css` scoped to `.notification-screen`, using semantic tokens only.
- Element IDs, labels, accessible names, handlers and conditional rendering stay the same so existing tests keep passing.

## Verification
- Run the Notification tests and the full test suite, then check the build log.
- Use Playwright to screenshot each tab of Create and Edit at desktop and phone widths, checking for overflow.
