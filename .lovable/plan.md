# Notification Actions filter layout

## Requested change
Reduce the Search by Notification field width and place From Date and To Date beside it on the same row, with consistent spacing and aligned input edges.

## Current layout
The Notification Actions screen currently places search on a full-width row, the six dropdown filters on the next row, and the two date fields on a separate third row.

## Implementation
1. Combine search, From Date and To Date into the first row. Give search approximately half the available width and each date field approximately one quarter, keeping the existing date labels above their inputs.
2. Align the bottoms of the three inputs and retain the existing spacing, appearance and Reset control. Allow the controls to stack cleanly on narrow screens rather than overflowing.
3. Keep the six dropdown filters together below this row. Remove the separate date row.
4. Preserve search behavior, date values, date-range restrictions, Reset behavior, all other filters and SAP requests. Do not change status counts or table behavior.

## Verification
Check the running Notification Actions screen at wide and narrow widths, with and without Reset visible. Exercise search, both date filters and Reset to confirm their behavior remains unchanged, and check for build errors.

## Technical scope
Presentation-only changes in `src/pages/Notifications.tsx`; reuse existing controls and state. No changes to SAP integration or stored data.
