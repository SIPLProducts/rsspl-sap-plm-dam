# Freeze Work Order Actions columns up to Order Description

## What changes
On the Work Order Actions table, the first columns (Select, Order Type, Order Number, Order Description / Short Text) stay fixed on the left when scrolling sideways. All other columns (System Status onward) scroll as now. Data, filters, buttons, row clicks and SAP calls stay as they are.

## Technical details (src/pages/WorkOrders.tsx only)
- Find the index of the description column in `displayFields` (key KTEXT, or label containing "Description"). Columns from Select up to and including that index become frozen. If no such column is found, only Select is frozen.
- Measure the frozen header cell widths after render (ref + ResizeObserver) and compute cumulative `left` offsets.
- Apply `sticky` + `left` + `bg-card` (z-20 for headers so they also sit above the existing sticky top header; z-10 for body cells) to those header and body cells; add a subtle right border/shadow on the last frozen column.
- Row hover colour is kept on frozen cells via `group-hover:bg-muted` so frozen cells don't look different from the row.
- Loading/error/empty rows (colSpan) are unchanged.
