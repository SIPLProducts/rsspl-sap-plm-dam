# Professional Notification screen redesign (SAP Horizon Compact)

Based on sample design 1, which matches the recent Work Order screen style. Applies to Create and Edit Notification. This changes how the screen looks only.

## What changes visually
1. **Header bar**
   - A compact title row with Back on the left and the action buttons on the right, all the same height (outlined buttons for secondary actions, solid blue Save).
   - A light status strip below it showing Notification, Type, Status, Breakdown indicator and Order, laid out as separate label/value columns with thin dividers. Values still come from SAP.
2. **Tabs**
   - Pill-style tabs (Notification, Malfunction data, Items, Tasks, Activities) with a blue active state and icons. The tab row scrolls sideways on phones.
   - Items / Causes becomes a smaller segmented switch.
3. **Form sections**
   - Each section (Reference Object, Responsibilities, Start/End Dates, Subject, Start/End, Breakdown) sits in a rounded, bordered panel with a bold heading.
   - Labels sit beside their fields on desktop, and above them on phones.
   - Description text from F4 lookups shows in small gray text under the code field.
   - Read-only, focus and error styles are made consistent. Long Text stays full width.
   - Two columns on desktop, one on tablets and phones.
4. **Tables (Items, Causes, Tasks, Activities)**
   - Tables get panel styling, a gray header row, zebra rows, a hover highlight and pill-style status badges where SAP returns a status.
   - The Add button sits at the top right of each table and the remove icon stays beside each row.
   - Wide tables scroll inside their own panel.
5. **Consistency**
   - Uses the existing white/gray/blue theme colors and Manrope font, limited to this screen. The list page and other modules are unchanged.

## Unchanged
- All APIs, request bodies, CSRF handling, F4 lookups, Enter-to-fetch, QR, validation, save guards and Edit loading.
- Task/notification actions, popups and permissions.
- Row IDs, ordering, serial numbers, and hidden or removed fields.
- No new values or fields, and no test writes to live SAP.

## Technical details
- Edit only the presentation markup and classes in `NotificationWorkspace.tsx`, `NotificationHeader.tsx` and the header/table wrapper area of `CreateNotification.tsx`, plus styling in `src/styles/notification-workspace.css` scoped to `.notification-screen`.
- Use semantic design tokens only. Keep every element ID, label, accessible name, handler and conditional render the same so existing tests still find them.
- Inline labels use a CSS grid (`8rem minmax(0,1fr)`) at 768px and wider, falling back to stacked labels below that.

## Verification
- Run the Notification test suite and the full suite, and check the build log.
- Use Playwright to screenshot Create and Edit on every tab at desktop and phone widths, checking for overflow and overlapping controls.
- Capture a Create/Save request with controlled data to confirm the request body is unchanged.
