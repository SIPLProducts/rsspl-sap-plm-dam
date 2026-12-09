# Freeze Notification Actions columns up to Short Text

## What changes
On the Notification Actions table, Select, Notification Type, Notification No and Short Text stay fixed while you scroll sideways. All other columns scroll as now.

## Not changed
Data, column order, badges, filters, selection, actions, sticky header and SAP calls.

## Technical details
- In `src/pages/Notifications.tsx`, reuse the Work Order Actions approach: measure header cell widths (ref + ResizeObserver) for Select and columns up to the one whose label/key matches Short Text (QMTXT), and apply `sticky` with computed `left` offsets, `bg-card` background and a higher z-index to those header and body cells; a right border/shadow on the last frozen column.
- Row hover colour kept on frozen cells; loading/empty rows unchanged.
